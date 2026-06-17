import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

const registerDuration = new Trend("auth_register_duration");
const loginDuration = new Trend("auth_login_duration");
const authErrorRate = new Rate("auth_error_rate");

export const options = {
  scenarios: {
    auth_flow: {
      executor: "ramping-vus",
      stages: [
        { duration: "20s", target: 5 },
        { duration: "40s", target: 10 },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1000"],
    auth_register_duration: ["p(95)<1200"],
    auth_login_duration: ["p(95)<800"],
    auth_error_rate: ["rate<0.05"],
  },
};

function buildUser() {
  const uniqueId = `${Date.now()}-${__VU}-${__ITER}`;

  return {
    name: `Performance User ${uniqueId}`,
    email: `performance.${uniqueId}@gmail.com`,
    password: "123456",
  };
}

function jsonHeaders() {
  return {
    headers: {
      "Content-Type": "application/json",
    },
  };
}

function safeJson(response) {
  try {
    if (!response || !response.body) {
      return null;
    }

    return response.json();
  } catch {
    return null;
  }
}

export default function () {
  const user = buildUser();

  const registerResponse = http.post(
    `${BASE_URL}/api/auth/register`,
    JSON.stringify(user),
    jsonHeaders(),
  );

  registerDuration.add(registerResponse.timings.duration);

  const registerBody = safeJson(registerResponse);

  const registerOk = check(registerResponse, {
    "register should return 200 or 201": (res) =>
      res.status === 200 || res.status === 201,
    "register should return user": () => Boolean(registerBody?.user?.email),
  });

  authErrorRate.add(!registerOk);

  const loginResponse = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: user.email,
      password: user.password,
    }),
    jsonHeaders(),
  );

  loginDuration.add(loginResponse.timings.duration);

  const loginBody = safeJson(loginResponse);

  const loginOk = check(loginResponse, {
    "login should return 200": (res) => res.status === 200,
    "login should return token": () =>
      typeof loginBody?.token === "string" && loginBody.token.length > 0,
  });

  authErrorRate.add(!loginOk);

  sleep(1);
}