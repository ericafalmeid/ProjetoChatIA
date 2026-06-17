import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import http from "http";
import https from "https";
import fs from "fs";
import { fileURLToPath } from "url";
import { createProxyMiddleware, fixRequestBody } from "http-proxy-middleware";

process.env.SERVICE_NAME = process.env.SERVICE_NAME || "gateway";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const { logger } = await import("../../shared/logger.js");
const { requestContextMiddleware, httpMetricsMiddleware, metricsHandler } =
  await import("../../shared/observability.middleware.js");
const { appErrorsTotal } = await import("../../shared/metrics.js");
const { default: uploadRoutes } = await import("./routes/upload.routes.js");
const { connectRabbitMQ } = await import("../../shared/rabbitmq.js");
const { initializeSocketServer } = await import("./realtime/socket.service.js");
const { startImageStatusUpdatesConsumer } =
  await import("./realtime/image-status.consumer.js");

const app = express();
const PORT = Number(process.env.PORT || 3000);

function isTlsConfigured() {
  return Boolean(process.env.TLS_CERT_PATH && process.env.TLS_KEY_PATH);
}

function createHttpServer(expressApp) {
  const certPath = process.env.TLS_CERT_PATH;
  const keyPath = process.env.TLS_KEY_PATH;

  if (!certPath && !keyPath) {
    logger.warn("wss_tls_disabled", {
      component: "server",
      operation: "tls",
      message:
        "TLS_CERT_PATH/TLS_KEY_PATH não configurados. Usando HTTP/WS somente em desenvolvimento.",
    });

    return http.createServer(expressApp);
  }

  if (!certPath || !keyPath) {
    logger.error("wss_tls_incomplete_config", {
      component: "server",
      operation: "tls",
      certPath: certPath || null,
      keyPath: keyPath || null,
      message:
        "Configuração TLS incompleta. Configure TLS_CERT_PATH e TLS_KEY_PATH juntos.",
    });

    throw new Error("Configuração TLS incompleta. Informe TLS_CERT_PATH e TLS_KEY_PATH.");
  }

  const certExists = fs.existsSync(certPath);
  const keyExists = fs.existsSync(keyPath);

  if (!certExists || !keyExists) {
    logger.error("wss_tls_cert_missing", {
      component: "server",
      operation: "tls",
      certPath,
      keyPath,
      certExists,
      keyExists,
    });

    throw new Error(
      `Certificados TLS não encontrados. Certificado: ${certPath}, chave: ${keyPath}. ` +
        "Execute gateway/scripts/generate-certs.sh antes de iniciar o Gateway."
    );
  }

  let cert;
  let key;

  try {
    cert = fs.readFileSync(certPath, "utf8");
    key = fs.readFileSync(keyPath, "utf8");
  } catch (error) {
    logger.error("wss_tls_cert_load_failed", {
      component: "server",
      operation: "tls",
      certPath,
      keyPath,
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });

    throw new Error(
      `Falha ao carregar certificados TLS: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }

  logger.info("wss_tls_enabled", {
    component: "server",
    operation: "tls",
    certPath,
    keyPath,
    mode: "HTTPS/WSS",
  });

  return https.createServer(
    {
      cert,
      key,
      minVersion: "TLSv1.2",
      honorCipherOrder: true,
    },
    expressApp
  );
}

app.use(requestContextMiddleware("gateway"));
app.use(httpMetricsMiddleware());

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");

  if (isTlsConfigured()) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  next();
});

app.get("/metrics", metricsHandler);

app.use(
  "/api/auth",
  createProxyMiddleware({
    target: process.env.AUTH_SERVICE_URL || "http://localhost:3002",
    changeOrigin: true,
    pathRewrite: { "^/api/auth": "" },
    on: {
      proxyReq: (proxyReq, req, res) => {
        if (req.traceContext) {
          proxyReq.setHeader("x-trace-id", req.traceContext.traceId);
          proxyReq.setHeader("x-correlation-id", req.traceContext.correlationId);
          proxyReq.setHeader("x-request-id", req.traceContext.requestId);
        }

        fixRequestBody(proxyReq, req, res);
      },
      error: (error, req, res) => {
        appErrorsTotal.inc({
          component: "gateway-proxy",
          operation: "auth-service",
          error_code: "AUTH_PROXY_ERROR",
        });

        logger.error("auth_proxy_error", {
          component: "gateway-proxy",
          operation: "auth-service",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });

        if (!res.headersSent) {
          res.status(502).json({ error: "Auth Service unavailable" });
        }
      },
    },
  })
);

app.use(
  "/api/projects",
  createProxyMiddleware({
    target: process.env.PROJECTS_SERVICE_URL || "http://localhost:3003",
    changeOrigin: true,
    pathRewrite: (requestPath) => `/projects${requestPath}`,
    on: {
      proxyReq: (proxyReq, req, res) => {
        if (req.traceContext) {
          proxyReq.setHeader("x-trace-id", req.traceContext.traceId);
          proxyReq.setHeader("x-correlation-id", req.traceContext.correlationId);
          proxyReq.setHeader("x-request-id", req.traceContext.requestId);
        }

        fixRequestBody(proxyReq, req, res);
      },
      error: (error, req, res) => {
        appErrorsTotal.inc({
          component: "gateway-proxy",
          operation: "projects-service",
          error_code: "PROJECTS_PROXY_ERROR",
        });

        logger.error("projects_proxy_error", {
          component: "gateway-proxy",
          operation: "projects-service",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });

        if (!res.headersSent) {
          res.status(502).json({ error: "Projects Service unavailable" });
        }
      },
    },
  })
);

app.use(
  "/api/admin",
  createProxyMiddleware({
    target: process.env.PROJECTS_SERVICE_URL || "http://localhost:3003",
    changeOrigin: true,
    pathRewrite: (requestPath) => `/admin${requestPath}`,
    on: {
      proxyReq: (proxyReq, req, res) => {
        if (req.traceContext) {
          proxyReq.setHeader("x-trace-id", req.traceContext.traceId);
          proxyReq.setHeader("x-correlation-id", req.traceContext.correlationId);
          proxyReq.setHeader("x-request-id", req.traceContext.requestId);
        }

        fixRequestBody(proxyReq, req, res);
      },
      error: (error, req, res) => {
        appErrorsTotal.inc({
          component: "gateway-proxy",
          operation: "admin-service",
          error_code: "ADMIN_PROXY_ERROR",
        });

        logger.error("admin_proxy_error", {
          component: "gateway-proxy",
          operation: "admin-service",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });

        if (!res.headersSent) {
          res.status(502).json({ error: "Admin Service unavailable" });
        }
      },
    },
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "PixPro Gateway rodando",
    architecture: "CQRS com RabbitMQ, MinIO e WebSocket",
    tls: isTlsConfigured(),
  });
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "gateway",
    rabbitmqConfigured: Boolean(process.env.RABBITMQ_URL),
    minioConfigured: Boolean(process.env.MINIO_ENDPOINT),
    websocketEnabled: true,
    wssEnabled: isTlsConfigured(),
  });
});

app.use("/upload", uploadRoutes);

async function startServer() {
  try {
    logger.info("gateway_starting", {
      component: "gateway",
      operation: "startup",
      port: PORT,
      tlsCertPath: process.env.TLS_CERT_PATH || null,
      tlsKeyPath: process.env.TLS_KEY_PATH || null,
      rabbitmqUrlConfigured: Boolean(process.env.RABBITMQ_URL),
      redisUrlConfigured: Boolean(process.env.REDIS_URL),
    });

    if (!process.env.RABBITMQ_URL) {
      throw new Error("RABBITMQ_URL não foi encontrada no ambiente.");
    }

    const httpServer = createHttpServer(app);
    const channel = await connectRabbitMQ();
    const io = await initializeSocketServer(httpServer);

    await startImageStatusUpdatesConsumer(io, channel);

    httpServer.listen(PORT, "0.0.0.0", () => {
      const tlsEnabled = isTlsConfigured();

      logger.info("gateway_started", {
        component: "http",
        operation: "listen",
        port: PORT,
        host: "0.0.0.0",
        protocol: tlsEnabled ? "HTTPS/WSS" : "HTTP/WS",
        tlsEnabled,
      });
    });
  } catch (error) {
    appErrorsTotal.inc({
      component: "gateway",
      operation: "startup",
      error_code: "GATEWAY_START_FAILED",
    });

    logger.error("gateway_start_failed", {
      component: "gateway",
      operation: "startup",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });

    process.exit(1);
  }
}

startServer();
