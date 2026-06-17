import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

const traceStorage = new AsyncLocalStorage();

export function createTraceContext(values = {}) {
  const traceId = values.traceId || randomUUID();

  return {
    traceId,
    correlationId: values.correlationId || traceId,
    requestId: values.requestId || randomUUID(),
    spanId: values.spanId || randomUUID(),
    parentSpanId: values.parentSpanId || null,
    userId: values.userId || null,
    source: values.source || "internal",
  };
}

export function createChildTraceContext(parentContext = null, values = {}) {
  const parent = parentContext || getCurrentTraceContext() || {};

  return createTraceContext({
    traceId: values.traceId || parent.traceId,
    correlationId: values.correlationId || parent.correlationId,
    requestId: values.requestId || parent.requestId,
    parentSpanId: values.parentSpanId || parent.spanId || null,
    userId: values.userId || parent.userId || null,
    source: values.source || parent.source || "internal",
  });
}

export function createTraceContextFromRequest(req, serviceName) {
  return createTraceContext({
    traceId: req.headers["x-trace-id"],
    correlationId: req.headers["x-correlation-id"],
    requestId: req.headers["x-request-id"],
    source: serviceName,
  });
}

export function getCurrentTraceContext() {
  return traceStorage.getStore() || null;
}

export function runWithTraceContext(traceContext, callback) {
  return traceStorage.run(traceContext, callback);
}

export function attachTraceToEvent(event) {
  const currentTrace = getCurrentTraceContext();

  if (!currentTrace || event.trace) {
    return event;
  }

  return {
    ...event,
    trace: currentTrace,
  };
}

export function getTraceContextFromEvent(event, serviceName) {
  if (event?.trace) {
    return createChildTraceContext(event.trace, {
      source: serviceName,
      userId: event.data?.userId || event.trace.userId || null,
    });
  }

  return createTraceContext({
    source: serviceName,
    userId: event?.data?.userId || null,
  });
}
