import { EXCHANGES } from "./events.js";
import { getChannel } from "./rabbitmq.js";
import { logger } from "./logger.js";
import { attachTraceToEvent } from "./trace-context.js";
import { eventsPublishedTotal, appErrorsTotal } from "./metrics.js";

export function publishEvent(routingKey, event) {
  const channel = getChannel();
  const eventWithTrace = attachTraceToEvent(event);

  try {
    channel.publish(
      EXCHANGES.EVENTS,
      routingKey,
      Buffer.from(JSON.stringify(eventWithTrace)),
      {
        persistent: true,
        contentType: "application/json",
        headers: {
          traceId: eventWithTrace.trace?.traceId,
          correlationId: eventWithTrace.trace?.correlationId,
        },
      },
    );

    eventsPublishedTotal.inc({
      event_type: eventWithTrace.eventType || "unknown",
      routing_key: routingKey,
    });

    logger.info("event_published", {
      component: "rabbitmq",
      operation: "publish",
      exchange: EXCHANGES.EVENTS,
      routingKey,
      eventType: eventWithTrace.eventType,
      eventId: eventWithTrace.eventId,
    });
  } catch (error) {
    appErrorsTotal.inc({
      component: "rabbitmq",
      operation: "publish",
      error_code: "EVENT_PUBLISH_FAILED",
    });

    logger.error("event_publish_failed", {
      component: "rabbitmq",
      operation: "publish",
      routingKey,
      eventType: event?.eventType,
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });

    throw error;
  }
}
