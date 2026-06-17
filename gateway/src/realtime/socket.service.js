import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";
import jwt from "jsonwebtoken";

import { logger } from "../../../shared/logger.js";
import {
  connectionLimitMiddleware,
  registerDisconnectTracking,
  checkMessageRateLimit,
  validateIncomingMessage,
  buildCorsOptions,
  getSecurityMetrics,
} from "./wss-security.js";

export async function initializeSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: buildCorsOptions(),
    transports: ["websocket"],
    maxHttpBufferSize: parseInt(process.env.WS_MAX_MESSAGE_SIZE_BYTES ?? "4096", 10),
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  // ── Redis Adapter (lógica original preservada) ─────────────────
  const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

  const pubClient = createClient({ url: redisUrl });
  const subClient = pubClient.duplicate();

  pubClient.on("error", (err) =>
    logger.error("wss_redis_pub_error", {
      component: "socket-service",
      operation: "redis",
      errorMessage: err.message,
    })
  );
  subClient.on("error", (err) =>
    logger.error("wss_redis_sub_error", {
      component: "socket-service",
      operation: "redis",
      errorMessage: err.message,
    })
  );

  await Promise.all([pubClient.connect(), subClient.connect()]);
  io.adapter(createAdapter(pubClient, subClient));

  const instanceId = process.env.INSTANCE_ID || "gateway-local";
  logger.info("wss_redis_adapter_connected", {
    component: "socket-service",
    operation: "redis",
    instanceId,
    redisUrl,
  });

  // ── Middleware 1: Limite de conexões e IPs bloqueados ──────────
  io.use(connectionLimitMiddleware);

  // ── Middleware 2: Autenticação JWT (lógica original preservada) ─
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      logger.warn("wss_auth_missing_token", {
        component: "socket-service",
        operation: "auth",
        socketId: socket.id,
        ip: socket.handshake.address,
      });
      return next(new Error("Authentication token is required."));
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      logger.error("wss_auth_no_secret", {
        component: "socket-service",
        operation: "auth",
      });
      return next(new Error("JWT_SECRET não foi configurado."));
    }

    try {
      const user = jwt.verify(token, secret);
      socket.data.user = user;

      logger.info("wss_auth_success", {
        component: "socket-service",
        operation: "auth",
        socketId: socket.id,
        userId: user.userId,
      });

      return next();
    } catch (err) {
      logger.warn("wss_auth_invalid_token", {
        component: "socket-service",
        operation: "auth",
        socketId: socket.id,
        errorMessage: err.message,
      });
      return next(new Error("Invalid or expired token."));
    }
  });

  // ── Eventos de conexão ─────────────────────────────────────────
  io.on("connection", (socket) => {
    const userId = socket.data.user?.userId;

    // Lógica original: join na sala do usuário
    if (userId) {
      socket.join(`user:${userId}`);
      logger.info("wss_client_connected", {
        component: "socket-service",
        operation: "connection",
        instanceId,
        userId,
        socketId: socket.id,
      });
    }

    // Segurança: rastreia desconexão (cleanup de contadores)
    registerDisconnectTracking(socket);

    // Segurança: valida e aplica rate limiting em mensagens recebidas
    socket.onAny((eventName, ...args) => {
      if (!checkMessageRateLimit(socket)) {
        socket.emit("error", {
          code: "RATE_LIMIT_EXCEEDED",
          message: "Too many requests. Please slow down.",
        });
        return;
      }

      const CLIENT_EVENTS = new Set(["ping", "subscribe", "unsubscribe"]);
      if (!CLIENT_EVENTS.has(eventName)) return;

      const rawPayload = args[0];
      const { valid, reason, data } = validateIncomingMessage({
        type: eventName,
        payload: rawPayload,
      });

      if (!valid) {
        logger.warn("wss_invalid_message", {
          component: "socket-service",
          operation: "message",
          socketId: socket.id,
          userId,
          eventName,
          reason,
        });
        socket.emit("error", { code: "INVALID_MESSAGE", message: reason });
        return;
      }

      if (data.type === "ping") {
        socket.emit("pong", { timestamp: Date.now() });
      }
    });

    // Lógica original: log de desconexão (bug do `reason` corrigido)
    socket.on("disconnect", (reason) => {
      if (userId) {
        logger.info("wss_client_disconnected", {
          component: "socket-service",
          operation: "disconnect",
          instanceId,
          userId,
          socketId: socket.id,
          reason,
        });
      }
    });
  });

  // Namespace /admin para métricas internas de segurança
  io.of("/admin").use((socket, next) => {
    const internalToken = socket.handshake.auth?.internalToken;
    if (internalToken !== process.env.INTERNAL_WS_TOKEN) {
      return next(new Error("FORBIDDEN"));
    }
    return next();
  });

  io.of("/admin").on("connection", (socket) => {
    socket.on("get-security-metrics", () => {
      socket.emit("security-metrics", getSecurityMetrics());
    });
  });

  logger.info("wss_server_initialized", {
    component: "socket-service",
    operation: "init",
    instanceId,
    transport: "websocket",
    tlsEnabled: Boolean(process.env.TLS_CERT_PATH),
  });

  return io;
}
