import http from "k6/http";
import { check, sleep, fail } from "k6";
import { Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

const PROJECTS_GATEWAY_PATH = "/api/projects/projects";

const projectCreateDuration = new Trend("project_create_duration");
const projectListDuration = new Trend("project_list_duration");
const projectErrorRate = new Rate("project_error_rate");

export const options = {
  scenarios: {
    projects_flow: {
      executor: "ramping-vus",
      stages: [
        { duration: "20s", target: 3 },
        { duration: "40s", target: 5 },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.10"],
    http_req_duration: ["p(95)<2000"],
    project_create_duration: ["p(95)<1500"],
    project_list_duration: ["p(95)<1200"],
    project_error_rate: ["rate<0.10"],
  },
};

function jsonHeaders(token) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return { headers };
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

function shouldLogDebug() {
  return __VU === 1 && __ITER < 3;
}

export function setup() {
  const uniqueId = `${Date.now()}`;

  const user = {
    name: `Project Performance User ${uniqueId}`,
    email: `project.performance.${uniqueId}@gmail.com`,
    password: "123456",
  };

  const registerResponse = http.post(
    `${BASE_URL}/api/auth/register`,
    JSON.stringify(user),
    jsonHeaders(),
  );

  const registerBody = safeJson(registerResponse);

  const registerOk = check(registerResponse, {
    "setup register should return 200 or 201": (res) =>
      res.status === 200 || res.status === 201,
    "setup register should return user": () =>
      Boolean(registerBody?.user?.email),
  });

  if (!registerOk) {
    console.log(`Register status: ${registerResponse.status}`);
    console.log(`Register body: ${registerResponse.body}`);
    fail("Project performance setup failed during register.");
  }

  const loginResponse = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: user.email,
      password: user.password,
    }),
    jsonHeaders(),
  );

  const loginBody = safeJson(loginResponse);

  const loginOk = check(loginResponse, {
    "setup login should return 200": (res) => res.status === 200,
    "setup login should return token": () =>
      typeof loginBody?.token === "string" && loginBody.token.length > 0,
  });

  if (!loginOk) {
    console.log(`Login status: ${loginResponse.status}`);
    console.log(`Login body: ${loginResponse.body}`);
    fail("Project performance setup failed during login.");
  }

  return {
    token: loginBody.token,
  };
}

export default function (data) {
  const token = data.token;

  const createResponse = http.post(
    `${BASE_URL}${PROJECTS_GATEWAY_PATH}`,
    JSON.stringify({
      name: `Performance Project ${Date.now()}-${__VU}-${__ITER}`,
      category: "Performance",
    }),
    jsonHeaders(token),
  );

  projectCreateDuration.add(createResponse.timings.duration);

  const createBody = safeJson(createResponse);

  if (shouldLogDebug()) {
    console.log(`Project create URL: ${BASE_URL}${PROJECTS_GATEWAY_PATH}`);
    console.log(`Project create status: ${createResponse.status}`);
    console.log(`Project create body: ${createResponse.body}`);
  }

  const createOk = check(createResponse, {
    "project create should return 200 or 201": (res) =>
      res.status === 200 || res.status === 201,
    "project create should return project data": () =>
      Boolean(
        createBody?.data?.id ||
          createBody?.project?.id ||
          createBody?.id,
      ),
  });

  projectErrorRate.add(!createOk);

  const listResponse = http.get(
    `${BASE_URL}${PROJECTS_GATEWAY_PATH}?page=1&limit=10`,
    jsonHeaders(token),
  );

  projectListDuration.add(listResponse.timings.duration);

  const listBody = safeJson(listResponse);

  if (shouldLogDebug()) {
    console.log(
      `Project list URL: ${BASE_URL}${PROJECTS_GATEWAY_PATH}?page=1&limit=10`,
    );
    console.log(`Project list status: ${listResponse.status}`);
    console.log(`Project list body: ${listResponse.body}`);
  }

  const listOk = check(listResponse, {
    "project list should return 200": (res) => res.status === 200,
    "project list should return a valid response": () =>
      Array.isArray(listBody?.data) ||
      Array.isArray(listBody?.projects) ||
      Array.isArray(listBody),
  });

  projectErrorRate.add(!listOk);

  sleep(1);
}