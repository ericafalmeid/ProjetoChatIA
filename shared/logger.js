import winston from "winston";
import { getCurrentTraceContext } from "./trace-context.js";

const serviceName =
  process.env.SERVICE_NAME || process.env.INSTANCE_ID || "pixpro-service";
const instanceId = process.env.INSTANCE_ID || serviceName;

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  defaultMeta: {
    service: serviceName,
    instanceId,
    environment: process.env.NODE_ENV || "development",
  },
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format((info) => {
      const traceContext = getCurrentTraceContext();

      if (traceContext) {
        info.traceId = traceContext.traceId;
        info.correlationId = traceContext.correlationId;
        info.requestId = traceContext.requestId;
        info.spanId = traceContext.spanId;
        info.parentSpanId = traceContext.parentSpanId;
        info.userId = traceContext.userId;
      }

      return info;
    })(),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console()],
});

export { logger };
