import dotenv from "dotenv";

process.env.SERVICE_NAME = process.env.SERVICE_NAME || "notification-service";

dotenv.config();

const { connectRabbitMQ } = await import("../../shared/rabbitmq.js");
const { EVENTS, QUEUES } = await import("../../shared/events.js");
const { logger } = await import("../../shared/logger.js");
const { startMetricsServer } = await import("../../shared/metrics-server.js");
const {
  appErrorsTotal,
  eventsConsumedTotal,
  eventProcessingDurationSeconds,
  startTimer,
} = await import("../../shared/metrics.js");
const { getTraceContextFromEvent, runWithTraceContext } =
  await import("../../shared/trace-context.js");

startMetricsServer(process.env.METRICS_PORT || 3011, "notification-service");

async function startNotificationConsumer() {
  const channel = await connectRabbitMQ();

  logger.info("notification_consumer_started", {
    component: "notification-service",
    operation: "consume",
    queue: QUEUES.NOTIFICATIONS,
  });

  channel.consume(
    QUEUES.NOTIFICATIONS,
    async (message) => {
      if (!message) {
        return;
      }

      const stopTimer = startTimer();
      let event;
      let status = "success";

      try {
        event = JSON.parse(message.content.toString());
        const traceContext = getTraceContextFromEvent(
          event,
          "notification-service",
        );

        await runWithTraceContext(traceContext, async () => {
          if (event.eventType === EVENTS.IMAGE_PROCESSED) {
            logger.info("notification_success_ready", {
              component: "notification-service",
              operation: "notify-image-processed",
              userId: event.data.userId,
              projectId: event.data.projectId,
              imageId: event.data.imageId,
              result: event.data.result,
            });
          }

          if (event.eventType === EVENTS.PROCESSING_ERROR) {
            logger.warn("notification_error_ready", {
              component: "notification-service",
              operation: "notify-image-failed",
              userId: event.data.userId,
              projectId: event.data.projectId,
              imageId: event.data.imageId,
              error: event.data.error,
            });
          }
        });
      } catch (error) {
        status = "failed";

        appErrorsTotal.inc({
          component: "notification-service",
          operation: "consume",
          error_code: "NOTIFICATION_CONSUME_FAILED",
        });

        logger.error("notification_consume_failed", {
          component: "notification-service",
          operation: "consume",
          queue: QUEUES.NOTIFICATIONS,
          eventType: event?.eventType || "unknown",
          errorMessage:
            error instanceof Error ? error.message : "Unknown error",
          stack: error instanceof Error ? error.stack : undefined,
        });
      } finally {
        const eventType = event?.eventType || "unknown";

        eventsConsumedTotal.inc({
          event_type: eventType,
          queue: QUEUES.NOTIFICATIONS,
          status,
        });

        eventProcessingDurationSeconds.observe(
          {
            event_type: eventType,
            queue: QUEUES.NOTIFICATIONS,
            status,
          },
          stopTimer(),
        );

        channel.ack(message);
      }
    },
    {
      noAck: false,
    },
  );
}

startNotificationConsumer();
