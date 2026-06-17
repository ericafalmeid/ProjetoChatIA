/**
 * wss-security.js
 * Camada de segurança para o servidor WebSocket Seguro (WSS).
 */

import { logger } from "../../../shared/logger.js";

const CONFIG = {
  MAX_CONNECTIONS: parseInt(process.env.WS_MAX_CONNECTIONS ?? "500", 10),
  MAX_CONNECTIONS_PER_IP: parseInt(process.env.WS_MAX_CONNECTIONS_PER_IP ?? "10", 10),
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.WS_RATE_LIMIT_WINDOW_MS ?? "60000", 10),
  RATE_LIMIT_MAX_MESSAGES: parseInt(process.env.WS_RATE_LIMIT_MAX_MESSAGES ?? "100", 10),
  MAX_MESSAGE_SIZE_BYTES: parseInt(process.env.WS_MAX_MESSAGE_SIZE_BYTES ?? "4096", 10),
  BLOCK_DURATION_MS: parseInt(process.env.WS_BLOCK_DURATION_MS ?? "300000", 10),
};

const messageRates = new Map();
const connectionsByIp = new Map();
const blockedIps = new Map();
let totalConnections = 0;

function getClientIp(socket) {
  return (
    socket.handshake.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    socket.handshake.address ||
    "unknown"
  );
}

function isIpBlocked(ip) {
  const unblockAt = blockedIps.get(ip);
  if (!unblockAt) return false;
  if (Date.now() >= unblockAt) {
    blockedIps.delete(ip);
    return false;
  }
  return true;
}

function blockIp(ip, reason) {
  const unblockAt = Date.now() + CONFIG.BLOCK_DURATION_MS;
  blockedIps.set(ip, unblockAt);
  logger.warn("wss_ip_blocked", {
    component: "wss-security",
    operation: "block_ip",
    ip,
    reason,
    blockedUntil: new Date(unblockAt).toISOString(),
  });
}

export function connectionLimitMiddleware(socket, next) {
  const ip = getClientIp(socket);

  if (isIpBlocked(ip)) {
    logger.warn("wss_blocked_ip_attempt", {
      component: "wss-security",
      operation: "connection",
      ip,
      socketId: socket.id,
    });
    return next(new Error("CONNECTION_BLOCKED"));
  }

  if (totalConnections >= CONFIG.MAX_CONNECTIONS) {
    logger.warn("wss_max_connections_reached", {
      component: "wss-security",
      operation: "connection",
      totalConnections,
      ip,
    });
    return next(new Error("SERVER_OVERLOAD"));
  }

  const ipConnections = connectionsByIp.get(ip) ?? [];
  if (ipConnections.length >= CONFIG.MAX_CONNECTIONS_PER_IP) {
    blockIp(ip, "TOO_MANY_CONNECTIONS_FROM_IP");
    return next(new Error("TOO_MANY_CONNECTIONS"));
  }

  connectionsByIp.set(ip, [...ipConnections, socket.id]);
  totalConnections++;

  logger.info("wss_connection_accepted", {
    component: "wss-security",
    operation: "connection",
    ip,
    socketId: socket.id,
    totalConnections,
  });

  return next();
}

export function registerDisconnectTracking(socket) {
  const ip = getClientIp(socket);

  socket.on("disconnect", (reason) => {
    const ipConnections = connectionsByIp.get(ip) ?? [];
    const remaining = ipConnections.filter((id) => id !== socket.id);
    if (remaining.length === 0) {
      connectionsByIp.delete(ip);
    } else {
      connectionsByIp.set(ip, remaining);
    }

    messageRates.delete(socket.id);
    totalConnections = Math.max(0, totalConnections - 1);

    logger.info("wss_disconnected", {
      component: "wss-security",
      operation: "disconnect",
      ip,
      socketId: socket.id,
      userId: socket.data.user?.userId,
      reason,
      totalConnections,
    });
  });
}

export function checkMessageRateLimit(socket) {
  const ip = getClientIp(socket);
  const now = Date.now();
  const entry = messageRates.get(socket.id) ?? { count: 0, windowStart: now };

  if (now - entry.windowStart >= CONFIG.RATE_LIMIT_WINDOW_MS) {
    entry.count = 1;
    entry.windowStart = now;
    messageRates.set(socket.id, entry);
    return true;
  }

  entry.count++;
  messageRates.set(socket.id, entry);

  if (entry.count > CONFIG.RATE_LIMIT_MAX_MESSAGES) {
    logger.warn("wss_rate_limit_exceeded", {
      component: "wss-security",
      operation: "message",
      socketId: socket.id,
      userId: socket.data.user?.userId,
      ip,
      messageCount: entry.count,
      windowMs: CONFIG.RATE_LIMIT_WINDOW_MS,
    });

    if (entry.count > CONFIG.RATE_LIMIT_MAX_MESSAGES * 2) {
      blockIp(ip, "MESSAGE_FLOOD");
      socket.disconnect(true);
    }

    return false;
  }

  return true;
}

export function validateIncomingMessage(rawData) {
  const serialized =
    typeof rawData === "string" ? rawData : JSON.stringify(rawData);

  if (serialized.length > CONFIG.MAX_MESSAGE_SIZE_BYTES) {
    return {
      valid: false,
      reason: `MESSAGE_TOO_LARGE: ${serialized.length} > ${CONFIG.MAX_MESSAGE_SIZE_BYTES} bytes`,
    };
  }

  if (typeof rawData !== "object" || rawData === null || Array.isArray(rawData)) {
    return { valid: false, reason: "INVALID_FORMAT: must be a JSON object" };
  }

  if (typeof rawData.type !== "string" || rawData.type.trim() === "") {
    return { valid: false, reason: "MISSING_FIELD: type" };
  }

  const allowedTopLevelKeys = new Set(["type", "payload", "requestId"]);
  const sanitized = {};
  for (const key of allowedTopLevelKeys) {
    if (key in rawData) {
      sanitized[key] = rawData[key];
    }
  }

  const ALLOWED_EVENT_TYPES = new Set(["ping", "subscribe", "unsubscribe"]);

  if (!ALLOWED_EVENT_TYPES.has(sanitized.type)) {
    return {
      valid: false,
      reason: `FORBIDDEN_EVENT_TYPE: ${sanitized.type}`,
    };
  }

  return { valid: true, data: sanitized };
}

export function buildCorsOptions() {
  const rawOrigins = process.env.FRONTEND_URL || "http://localhost:5173";
  const allowedOrigins = rawOrigins.split(",").map((o) => o.trim());

  return {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      logger.warn("wss_cors_rejected", {
        component: "wss-security",
        operation: "cors",
        origin,
        allowedOrigins,
      });

      return callback(new Error("CORS_REJECTED"));
    },
    methods: ["GET", "POST"],
    credentials: true,
  };
}

export function getSecurityMetrics() {
  return {
    totalConnections,
    uniqueIps: connectionsByIp.size,
    blockedIps: blockedIps.size,
    activeRateLimitEntries: messageRates.size,
    config: CONFIG,
  };
}

export { CONFIG as WS_CONFIG };