import dotenv from "dotenv";
import { randomUUID } from "crypto";
import path from "path";

process.env.SERVICE_NAME =
  process.env.SERVICE_NAME || "image-processing-service";

dotenv.config();

const { connectRabbitMQ } = await import("../../shared/rabbitmq.js");
const { EVENTS, QUEUES, ROUTING_KEYS } = await import("../../shared/events.js");
const { publishEvent } = await import("../../shared/eventBus.service.js");
const { markImageCompleted, markImageFailed } =
  await import("../../shared/image.repository.js");
const {
  normalizeProcessingOptions,
  normalizeProcessingPreset,
  processImageWithGemini,
} = await import("./gemini.service.js");
const { processImageWithResilience } = await import("./resilience.service.js");
const { readObjectFromMinio, uploadProcessedImageToMinio } =
  await import("./minio.service.js");
const { logger } = await import("../../shared/logger.js");
const { startMetricsServer } = await import("../../shared/metrics-server.js");
const {
  appErrorsTotal,
  eventsConsumedTotal,
  eventProcessingDurationSeconds,
  imageProcessingTotal,
  externalDependencyDurationSeconds,
  startTimer,
} = await import("../../shared/metrics.js");
const { getTraceContextFromEvent, runWithTraceContext } =
  await import("../../shared/trace-context.js");

startMetricsServer(
  process.env.METRICS_PORT || 3010,
  "image-processing-service",
);

function getOutputExtension(mimeType) {
  const extensionMap = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };

  return extensionMap[mimeType] || ".png";
}

function getProcessingPayload(event) {
  const preset = normalizeProcessingPreset(
    event.data.processingOptions?.preset || event.data.processingPreset,
  );

  const processingOptions = normalizeProcessingOptions({
    ...event.data.processingOptions,
    model: event.data.processingOptions?.model || event.data.processingModel,
  });

  return {
    preset,
    processingOptions,
  };
}

function publishImageProcessingStartedEvent(event, processingPayload) {
  const imageProcessingStartedEvent = {
    eventId: randomUUID(),
    eventType: EVENTS.IMAGE_PROCESSING_STARTED,
    version: "1.0",
    occurredAt: new Date().toISOString(),
    data: {
      imageId: event.data.imageId,
      projectId: event.data.projectId,
      userId: event.data.userId,
      fileName: event.data.fileName,
      status: "PROCESSING",
      originalUrl: event.data.imageUrl,
      processedUrl: null,
      processingPreset: processingPayload.preset,
      processingModel: processingPayload.processingOptions.model,
      processingOptions: {
        ...processingPayload.processingOptions,
        preset: processingPayload.preset,
      },
      result: null,
      error: null,
      processedAt: new Date().toISOString(),
    },
  };

  publishEvent(
    ROUTING_KEYS.IMAGE_PROCESSING_STARTED,
    imageProcessingStartedEvent,
  );

  logger.info("image_processing_started_event_published", {
    component: "image-processing",
    operation: "publish-processing-started",
    eventType: EVENTS.IMAGE_PROCESSING_STARTED,
    imageId: event.data.imageId,
    projectId: event.data.projectId,
    userId: event.data.userId,
    processingPreset: processingPayload.preset,
    processingModel: processingPayload.processingOptions.model,
  });
}

async function processUploadedImage(event) {
  const processingPayload = getProcessingPayload(event);
  const preset = processingPayload.preset;
  const processingOptions = processingPayload.processingOptions;

  logger.info("image_processing_started", {
    component: "image-processing",
    operation: "process-image",
    imageId: event.data.imageId,
    projectId: event.data.projectId,
    userId: event.data.userId,
    preset,
    processingModel: processingOptions.model,
    quality: processingOptions.quality,
    creativity: processingOptions.creativity,
  });

  const stopReadTimer = startTimer();
  const originalBuffer = await readObjectFromMinio(event.data.storedFileName);

  externalDependencyDurationSeconds.observe(
    {
      dependency: "minio",
      operation: "read-original-image",
      status: "success",
    },
    stopReadTimer(),
  );

  const result = await processImageWithResilience({
    imageBuffer: originalBuffer,
    mimeType: event.data.mimeType,
    preset,
    processingOptions,
    processExternalImage: processImageWithGemini,
  });

  const outputExtension = getOutputExtension(result.mimeType);
  const parsedName = path.parse(event.data.fileName);
  const modelSlug = result.modelAlias || result.model || "gemini";
  const processedObjectName = `processed/projects/${event.data.projectId}/${event.data.imageId}-${result.preset}-${modelSlug}${outputExtension}`;
  const stopUploadTimer = startTimer();

  const processedUrl = await uploadProcessedImageToMinio({
    objectName: processedObjectName,
    buffer: result.buffer,
    mimeType: result.mimeType,
  });

  externalDependencyDurationSeconds.observe(
    {
      dependency: "minio",
      operation: "upload-processed-image",
      status: "success",
    },
    stopUploadTimer(),
  );

  const metadata = {
    processing: {
      preset: result.preset,
      provider: result.fallback ? "local-fallback" : "google-gemini",
      model: result.model,
      modelAlias: result.modelAlias,
      quality: result.quality,
      creativity: result.creativity,
      text: result.text,
      fallback: Boolean(result.fallback),
      originalObjectName: event.data.storedFileName,
      processedObjectName,
      outputFileName: `${parsedName.name}-${result.preset}-${modelSlug}${outputExtension}`,
      completedAt: new Date().toISOString(),
    },
  };

  await markImageCompleted(event.data.imageId, processedUrl, metadata);

  imageProcessingTotal.inc({
    preset,
    status: result.fallback ? "fallback_completed" : "completed",
  });

  logger.info("image_processing_completed", {
    component: "image-processing",
    operation: "process-image",
    imageId: event.data.imageId,
    projectId: event.data.projectId,
    userId: event.data.userId,
    preset,
    processingModel: result.modelAlias || result.model,
    quality: result.quality,
    creativity: result.creativity,
    fallback: Boolean(result.fallback),
  });

  return {
    processedUrl,
    result: metadata.processing,
    processingPayload,
  };
}

async function startImageProcessingConsumer() {
  const channel = await connectRabbitMQ();

  logger.info("image_processing_consumer_started", {
    component: "image-processing",
    operation: "consume",
    queue: QUEUES.IMAGE_PROCESS,
  });

  channel.consume(
    QUEUES.IMAGE_PROCESS,
    async (message) => {
      if (!message) {
        return;
      }

      const stopEventTimer = startTimer();
      let event;
      let status = "success";

      try {
        event = JSON.parse(message.content.toString());

        const traceContext = getTraceContextFromEvent(
          event,
          "image-processing-service",
        );

        await runWithTraceContext(traceContext, async () => {
          logger.info("image_processing_event_received", {
            component: "image-processing",
            operation: "consume",
            queue: QUEUES.IMAGE_PROCESS,
            eventType: event.eventType,
            eventId: event.eventId,
          });

          const processingPayload = getProcessingPayload(event);

          publishImageProcessingStartedEvent(event, processingPayload);

          const processingResult = await processUploadedImage(event);

          const imageProcessedEvent = {
            eventId: randomUUID(),
            eventType: EVENTS.IMAGE_PROCESSED,
            version: "1.0",
            occurredAt: new Date().toISOString(),
            data: {
              imageId: event.data.imageId,
              projectId: event.data.projectId,
              userId: event.data.userId,
              fileName: event.data.fileName,
              status: "COMPLETED",
              originalUrl: event.data.imageUrl,
              processedUrl: processingResult.processedUrl,
              processingPreset: processingResult.processingPayload.preset,
              processingModel:
                processingResult.processingPayload.processingOptions.model,
              processingOptions: {
                ...processingResult.processingPayload.processingOptions,
                preset: processingResult.processingPayload.preset,
              },
              result: processingResult.result,
              processedAt: new Date().toISOString(),
            },
          };

          publishEvent(ROUTING_KEYS.IMAGE_PROCESSED, imageProcessedEvent);
        });
      } catch (error) {
        status = "failed";

        appErrorsTotal.inc({
          component: "image-processing",
          operation: "process-image",
          error_code: "IMAGE_PROCESSING_FAILED",
        });

        const failedPreset =
          event?.data?.processingOptions?.preset ||
          event?.data?.processingPreset ||
          "unknown";

        imageProcessingTotal.inc({
          preset: failedPreset,
          status: "failed",
        });

        logger.error("image_processing_failed", {
          component: "image-processing",
          operation: "process-image",
          queue: QUEUES.IMAGE_PROCESS,
          eventType: event?.eventType || "unknown",
          imageId: event?.data?.imageId,
          projectId: event?.data?.projectId,
          userId: event?.data?.userId,
          errorMessage:
            error instanceof Error ? error.message : "Unknown error",
          stack: error instanceof Error ? error.stack : undefined,
        });

        if (event?.data?.imageId) {
          const processingPayload = getProcessingPayload(event);

          await markImageFailed(event.data.imageId, {
            error: {
              code: "IMAGE_PROCESSING_FAILED",
              message: "Não foi possível processar a imagem enviada.",
              details: error instanceof Error ? error.message : "Unknown error",
            },
            processing: {
              preset: processingPayload.preset,
              modelAlias: processingPayload.processingOptions.model,
              quality: processingPayload.processingOptions.quality,
              creativity: processingPayload.processingOptions.creativity,
              fallback: false,
            },
          });

          const processingErrorEvent = {
            eventId: randomUUID(),
            eventType: EVENTS.PROCESSING_ERROR,
            version: "1.0",
            occurredAt: new Date().toISOString(),
            data: {
              imageId: event.data.imageId,
              projectId: event.data.projectId,
              userId: event.data.userId,
              fileName: event.data.fileName,
              status: "FAILED",
              originalUrl: event.data.imageUrl,
              processedUrl: null,
              processingPreset: processingPayload.preset,
              processingModel: processingPayload.processingOptions.model,
              processingOptions: {
                ...processingPayload.processingOptions,
                preset: processingPayload.preset,
              },
              error: {
                code: "IMAGE_PROCESSING_FAILED",
                message: "Não foi possível processar a imagem enviada.",
                details:
                  error instanceof Error ? error.message : "Unknown error",
              },
              processedAt: new Date().toISOString(),
            },
          };

          publishEvent(ROUTING_KEYS.PROCESSING_ERROR, processingErrorEvent);
        }
      } finally {
        const eventType = event?.eventType || "unknown";

        eventsConsumedTotal.inc({
          event_type: eventType,
          queue: QUEUES.IMAGE_PROCESS,
          status,
        });

        eventProcessingDurationSeconds.observe(
          {
            event_type: eventType,
            queue: QUEUES.IMAGE_PROCESS,
            status,
          },
          stopEventTimer(),
        );

        channel.ack(message);
      }
    },
    {
      noAck: false,
    },
  );
}

startImageProcessingConsumer();
