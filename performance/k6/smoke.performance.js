import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
  scenarios: {
    gateway_smoke: {
      executor: "constant-vus",
      vus: 1,
      duration: "10s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
  },
};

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
  const response = http.get(`${BASE_URL}/health`);
  const body = safeJson(response);

  check(response, {
    "gateway health should return 200": (res) => res.status === 200,
    "gateway should return json body": () => body !== null,
    "gateway should identify service": () => body?.service === "gateway",
  });

  sleep(1);
}