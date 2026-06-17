import { EVENTS, QUEUES } from "../../../shared/events.js";
import { logger } from "../../../shared/logger.js";

function normalizeImageStatus(event) {
  if (event?.eventType === EVENTS.IMAGE_PROCESSING_STARTED) {
    return "PROCESSING";
  }

  if (event?.eventType === EVENTS.IMAGE_PROCESSED) {
    return "COMPLETED";
  }

  if (event?.eventType === EVENTS.PROCESSING_ERROR) {
    return "FAILED";
  }

  return event?.data?.status;
}

function buildImageStatusPayload(event) {
  const data = event?.data ?? {};

  return {
    imageId: data.imageId,
    projectId: data.projectId,
    userId: data.userId,
    fileName: data.fileName,
    status: normalizeImageStatus(event),
    originalUrl: data.originalUrl ?? data.imageUrl,
    processedUrl: data.processedUrl ?? null,
    result: data.result ?? null,
    error: data.error ?? null,
    processedAt:
      data.processedAt ?? event?.occurredAt ?? new Date().toISOString(),
  };
}

function isSupportedImageStatusEvent(event) {
  return (
    event?.eventType === EVENTS.IMAGE_PROCESSING_STARTED ||
    event?.eventType === EVENTS.IMAGE_PROCESSED ||
    event?.eventType === EVENTS.PROCESSING_ERROR
  );
}

export async function startImageStatusUpdatesConsumer(io, channel) {
  if (!io) {
    throw new Error("Socket.IO server instance is required.");
  }

  if (!channel) {
    throw new Error("RabbitMQ channel is required.");
  }

  await channel.assertQueue(QUEUES.IMAGE_STATUS_UPDATES, {
    durable: true,
  });

  logger.info("image_status_consumer_started", {
    component: "gateway",
    operation: "consume-image-status",
    queue: QUEUES.IMAGE_STATUS_UPDATES,
  });

  await channel.consume(
    QUEUES.IMAGE_STATUS_UPDATES,
    async (message) => {
      if (!message) {
        return;
      }

      let event = null;

      try {
        event = JSON.parse(message.content.toString());

        if (!isSupportedImageStatusEvent(event)) {
          logger.warn("image_status_event_ignored", {
            component: "gateway",
            operation: "consume-image-status",
            queue: QUEUES.IMAGE_STATUS_UPDATES,
            eventType: event?.eventType ?? "unknown",
          });

          channel.ack(message);
          return;
        }

        const payload = buildImageStatusPayload(event);

        if (!payload.userId) {
          logger.warn("image_status_event_without_user", {
            component: "gateway",
            operation: "consume-image-status",
            queue: QUEUES.IMAGE_STATUS_UPDATES,
            eventType: event.eventType,
            imageId: payload.imageId,
            projectId: payload.projectId,
          });

          channel.ack(message);
          return;
        }

        if (!payload.imageId || !payload.projectId || !payload.status) {
          logger.warn("image_status_event_invalid_payload", {
            component: "gateway",
            operation: "consume-image-status",
            queue: QUEUES.IMAGE_STATUS_UPDATES,
            eventType: event.eventType,
            imageId: payload.imageId,
            projectId: payload.projectId,
            status: payload.status,
          });

          channel.ack(message);
          return;
        }

        const room = `user:${payload.userId}`;

        io.to(room).emit("image-status-updated", payload);

        logger.info("image_status_event_emitted", {
          component: "gateway",
          operation: "emit-image-status",
          queue: QUEUES.IMAGE_STATUS_UPDATES,
          eventType: event.eventType,
          userId: payload.userId,
          projectId: payload.projectId,
          imageId: payload.imageId,
          status: payload.status,
          room,
        });

        channel.ack(message);
      } catch (error) {
        logger.error("image_status_consumer_failed", {
          component: "gateway",
          operation: "consume-image-status",
          queue: QUEUES.IMAGE_STATUS_UPDATES,
          eventType: event?.eventType ?? "unknown",
          errorMessage:
            error instanceof Error ? error.message : "Unknown error",
          stack: error instanceof Error ? error.stack : undefined,
        });

        channel.nack(message, false, false);
      }
    },
    {
      noAck: false,
    },
  );
}
