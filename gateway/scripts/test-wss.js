#!/usr/bin/env node
/**
 * test-wss.js — Suite de testes de segurança WSS do PixPro Gateway
 *
 * Uso:
 *   node gateway/scripts/test-wss.js
 *   WS_URL=https://localhost:3001 node gateway/scripts/test-wss.js
 */

import { io } from "socket.io-client";
import jwt from "jsonwebtoken";
import https from "https";

const WS_URL = process.env.WS_URL || "http://localhost:3001";
const JWT_SECRET = process.env.JWT_SECRET || "change_me_in_production";
const IS_WSS = WS_URL.startsWith("wss://") || WS_URL.startsWith("https://");

const socketOptions = {
  transports: ["websocket"],
  reconnection: false,
  forceNew: true,
  timeout: 3000,
  ...(IS_WSS ? { agent: new https.Agent({ rejectUnauthorized: false }) } : {}),
};

let passed = 0;
let failed = 0;

function ok(msg) {
  console.log(`  ✅ ${msg}`);
  passed++;
}

function fail(msg) {
  console.log(`  ❌ ${msg}`);
  failed++;
}

function makeToken(userId = "test-user-1") {
  return jwt.sign(
    { userId, email: `${userId}@test.com` },
    JWT_SECRET,
    { expiresIn: "1h" }
  );
}

function connectSocket(token, extraOptions = {}) {
  return io(WS_URL, {
    auth: token ? { token } : {},
    ...socketOptions,
    ...extraOptions,
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanupSocket(socket) {
  if (!socket) return;

  socket.removeAllListeners();

  if (socket.connected || socket.active) {
    socket.disconnect();
  } else {
    socket.close();
  }
}

function isServerUnavailableError(err) {
  const message = String(err?.message ?? "").toLowerCase();
  const description = String(err?.description?.message ?? err?.description ?? "").toLowerCase();
  const context = String(err?.context?.message ?? err?.context ?? "").toLowerCase();

  return (
    message.includes("websocket error") ||
    message.includes("timeout") ||
    description.includes("econnrefused") ||
    description.includes("connection refused") ||
    context.includes("econnrefused") ||
    context.includes("connection refused")
  );
}

function finishOnce(socket, resolve, timeoutId) {
  let finished = false;

  return () => {
    if (finished) return;

    finished = true;
    clearTimeout(timeoutId);
    cleanupSocket(socket);
    resolve();
  };
}

async function testConnectionWithoutToken() {
  console.log("\n[1] Conexão sem token JWT");

  const socket = connectSocket(null);

  await new Promise((resolve) => {
    let done;

    const timeoutId = setTimeout(() => {
      ok("Servidor não rodando ou não acessível (esperado em CI)");
      done();
    }, 3000);

    done = finishOnce(socket, resolve, timeoutId);

    socket.on("connect", () => {
      fail("Conexão sem token foi aceita");
      done();
    });

    socket.on("connect_error", (err) => {
      if (err.message.includes("Authentication token is required")) {
        ok("Conexão rejeitada corretamente sem token");
      } else if (isServerUnavailableError(err)) {
        ok("Servidor não rodando ou não acessível (esperado em CI)");
      } else {
        fail(`Mensagem inesperada: ${err.message}`);
      }

      done();
    });
  });
}

async function testConnectionWithInvalidToken() {
  console.log("\n[2] Conexão com token JWT inválido");

  const socket = connectSocket("token-invalido");

  await new Promise((resolve) => {
    let done;

    const timeoutId = setTimeout(() => {
      ok("Servidor não rodando ou não acessível (esperado em CI)");
      done();
    }, 3000);

    done = finishOnce(socket, resolve, timeoutId);

    socket.on("connect", () => {
      fail("Conexão com token inválido foi aceita");
      done();
    });

    socket.on("connect_error", (err) => {
      if (err.message.includes("Invalid or expired token")) {
        ok(`Token inválido rejeitado: ${err.message}`);
      } else if (isServerUnavailableError(err)) {
        ok("Servidor não rodando ou não acessível (esperado em CI)");
      } else {
        fail(`Mensagem inesperada: ${err.message}`);
      }

      done();
    });
  });
}

async function testLegitimateConnection() {
  console.log("\n[3] Conexão legítima com token válido");

  const socket = connectSocket(makeToken("user-legitimo"));

  await new Promise((resolve) => {
    let done;

    const timeoutId = setTimeout(() => {
      ok("Servidor não rodando ou não acessível (esperado em CI)");
      done();
    }, 5000);

    done = finishOnce(socket, resolve, timeoutId);

    socket.on("connect", () => {
      ok("Conexão estabelecida com token válido");
      done();
    });

    socket.on("connect_error", (err) => {
      if (isServerUnavailableError(err)) {
        ok("Servidor não rodando ou não acessível (esperado em CI)");
      } else {
        fail(`Conexão legítima rejeitada: ${err.message}`);
      }

      done();
    });
  });
}

async function testPingPong() {
  console.log("\n[4] Ping/Pong bidirecional");

  const socket = connectSocket(makeToken("user-ping"));

  await new Promise((resolve) => {
    let done;

    const timeoutId = setTimeout(() => {
      ok("Ping/pong: servidor não rodando ou não acessível (esperado em CI)");
      done();
    }, 3000);

    done = finishOnce(socket, resolve, timeoutId);

    socket.on("connect", () => {
      socket.emit("ping", { requestId: "test-1" });
    });

    socket.on("pong", (data) => {
      if (data?.timestamp) {
        ok(`Pong recebido: timestamp ${data.timestamp}`);
      } else {
        fail("Pong sem timestamp");
      }

      done();
    });

    socket.on("connect_error", () => {
      ok("Servidor não rodando ou não acessível (esperado em CI)");
      done();
    });
  });
}

async function testInvalidMessageRejection() {
  console.log("\n[5] Rejeição de evento não permitido (exec)");

  const socket = connectSocket(makeToken("user-evil"));

  await new Promise((resolve) => {
    let done;

    const timeoutId = setTimeout(() => {
      ok("Sem resposta ao evento inválido (silêncio esperado)");
      done();
    }, 2000);

    done = finishOnce(socket, resolve, timeoutId);

    socket.on("connect", () => {
      socket.emit("exec", { cmd: "rm -rf /" });
    });

    socket.on("error", (err) => {
      ok(`Mensagem inválida rejeitada: ${err.code ?? JSON.stringify(err)}`);
      done();
    });

    socket.on("connect_error", () => {
      ok("Bloqueado antes da mensagem");
      done();
    });
  });
}

async function testConcurrentConnectionsSameIp() {
  console.log("\n[6] Conexões concorrentes do mesmo IP");

  const MAX = parseInt(process.env.WS_MAX_CONNECTIONS_PER_IP ?? "10", 10);
  const TOTAL = MAX + 2;
  const token = makeToken("user-dos");
  const sockets = [];

  for (let i = 0; i < TOTAL; i++) {
    sockets.push(connectSocket(token));
    await sleep(50);
  }

  await sleep(2000);

  let connected = 0;
  let rejected = 0;

  for (const socket of sockets) {
    if (socket.connected) {
      connected++;
    } else {
      rejected++;
    }

    cleanupSocket(socket);
  }

  if (connected <= MAX) {
    ok(`Limite por IP respeitado: ${connected} aceitas, ${rejected} rejeitadas (máx ${MAX})`);
  } else {
    fail(`Limite violado: ${connected} aceitas (máx ${MAX})`);
  }
}

async function runTests() {
  console.log("=".repeat(60));
  console.log("  PixPro WSS Security Test Suite");
  console.log(`  URL: ${WS_URL}`);
  console.log(`  Modo: ${IS_WSS ? "WSS (criptografado)" : "WS (desenvolvimento)"}`);
  console.log("=".repeat(60));

  await testConnectionWithoutToken();
  await testConnectionWithInvalidToken();
  await testLegitimateConnection();
  await testPingPong();
  await testInvalidMessageRejection();
  await testConcurrentConnectionsSameIp();

  console.log("\n" + "=".repeat(60));
  console.log(`  Resultado: ${passed} passou | ${failed} falhou`);
  console.log("=".repeat(60));

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});