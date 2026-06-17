import http from "node:http";
import { getMetrics, getMetricsContentType } from "./metrics.js";
import { logger } from "./logger.js";

export function startMetricsServer(port, serviceName) {
  if (!port) {
    return null;
  }

  const server = http.createServer(async (req, res) => {
    if (req.url === "/metrics") {
      res.writeHead(200, { "Content-Type": getMetricsContentType() });
      res.end(await getMetrics());
      return;
    }

    if (req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: serviceName }));
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  server.listen(Number(port), () => {
    logger.info("metrics_server_started", {
      component: "metrics",
      operation: "listen",
      port: Number(port),
      serviceName,
    });
  });

  return server;
}
