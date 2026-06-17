import { logger } from "./logger.js";
import {
  createTraceContextFromRequest,
  runWithTraceContext,
  getCurrentTraceContext,
} from "./trace-context.js";
import {
  getMetrics,
  getMetricsContentType,
  httpRequestsTotal,
  httpRequestDurationSeconds,
  startTimer,
} from "./metrics.js";

function resolveRoute(req) {
  return (
    req.route?.path || req.baseUrl || req.path || req.originalUrl || "unknown"
  );
}

export function requestContextMiddleware(serviceName) {
  return function applyRequestContext(req, res, next) {
    const traceContext = createTraceContextFromRequest(req, serviceName);

    req.traceContext = traceContext;
    res.setHeader("x-trace-id", traceContext.traceId);
    res.setHeader("x-correlation-id", traceContext.correlationId);
    res.setHeader("x-request-id", traceContext.requestId);

    runWithTraceContext(traceContext, () => next());
  };
}

export function httpMetricsMiddleware() {
  return function collectHttpMetrics(req, res, next) {
    const stopTimer = startTimer();

    res.on("finish", () => {
      const duration = stopTimer();
      const route = resolveRoute(req);
      const labels = {
        method: req.method,
        route,
        status_code: String(res.statusCode),
      };

      httpRequestsTotal.inc(labels);
      httpRequestDurationSeconds.observe(labels, duration);

      const traceContext = getCurrentTraceContext();

      logger.info("http_request_completed", {
        component: "http",
        operation: "request",
        method: req.method,
        route,
        statusCode: res.statusCode,
        durationSeconds: duration,
        traceId: traceContext?.traceId,
      });
    });

    next();
  };
}

export async function metricsHandler(req, res) {
  res.setHeader("Content-Type", getMetricsContentType());
  res.end(await getMetrics());
}
