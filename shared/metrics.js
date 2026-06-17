import client from "prom-client";

const serviceName =
  process.env.SERVICE_NAME || process.env.INSTANCE_ID || "pixpro-service";
const instanceId = process.env.INSTANCE_ID || serviceName;

client.register.setDefaultLabels({
  service: serviceName,
  instance: instanceId,
});

client.collectDefaultMetrics({
  register: client.register,
  prefix: "pixpro_",
});

export const httpRequestsTotal = new client.Counter({
  name: "pixpro_http_requests_total",
  help: "Total de requisições HTTP recebidas",
  labelNames: ["method", "route", "status_code"],
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: "pixpro_http_request_duration_seconds",
  help: "Duração das requisições HTTP em segundos",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
});

export const appErrorsTotal = new client.Counter({
  name: "pixpro_app_errors_total",
  help: "Total de erros da aplicação por componente e operação",
  labelNames: ["component", "operation", "error_code"],
});

export const eventsPublishedTotal = new client.Counter({
  name: "pixpro_events_published_total",
  help: "Total de eventos publicados no RabbitMQ",
  labelNames: ["event_type", "routing_key"],
});

export const eventsConsumedTotal = new client.Counter({
  name: "pixpro_events_consumed_total",
  help: "Total de eventos consumidos do RabbitMQ",
  labelNames: ["event_type", "queue", "status"],
});

export const eventProcessingDurationSeconds = new client.Histogram({
  name: "pixpro_event_processing_duration_seconds",
  help: "Duração do processamento de eventos em segundos",
  labelNames: ["event_type", "queue", "status"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, 60],
});

export const imageProcessingTotal = new client.Counter({
  name: "pixpro_image_processing_total",
  help: "Total de processamentos de imagem por preset e status",
  labelNames: ["preset", "status"],
});

export const externalDependencyDurationSeconds = new client.Histogram({
  name: "pixpro_external_dependency_duration_seconds",
  help: "Duração de chamadas para dependências externas em segundos",
  labelNames: ["dependency", "operation", "status"],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30],
});

export function startTimer() {
  const startedAt = process.hrtime.bigint();

  return function stopTimer() {
    const endedAt = process.hrtime.bigint();
    return Number(endedAt - startedAt) / 1_000_000_000;
  };
}

export async function getMetrics() {
  return client.register.metrics();
}

export function getMetricsContentType() {
  return client.register.contentType;
}
