import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

const uploadDuration = new Trend("upload_duration");
const uploadErrorRate = new Rate("upload_error_rate");

const imageFile = open("./assets/sample-image.png", "b");

export const options = {
  scenarios: {
    upload_flow: {
      executor: "ramping-vus",
      stages: [
        { duration: "20s", target: 2 },
        { duration: "40s", target: 5 },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1500"],
    upload_duration: ["p(95)<1500"],
    upload_error_rate: ["rate<0.05"],
  },
};

export default function () {
  const payload = {
    userId: `performance-user-${__VU}`,
    image: http.file(imageFile, "sample-image.png", "image/png"),
  };

  const response = http.post(`${BASE_URL}/upload`, payload);

  uploadDuration.add(response.timings.duration);

  const uploadOk = check(response, {
    "upload should return 202": (res) => res.status === 202,
    "upload should return imageId": (res) => {
      try {
        const body = res.json();
        return typeof body.imageId === "string" && body.imageId.length > 0;
      } catch {
        return false;
      }
    },
    "upload should return UPLOADED status": (res) => {
      try {
        const body = res.json();
        return body.status === "UPLOADED";
      } catch {
        return false;
      }
    },
  });

  uploadErrorRate.add(!uploadOk);

  sleep(1);
}