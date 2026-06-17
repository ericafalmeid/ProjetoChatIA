import { afterEach, describe, expect, it, vi } from "vitest";
import { httpClient, HttpError } from "./httpClient";

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function mockTextResponse(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain",
    },
  });
}

describe("httpClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should return JSON data when request succeeds", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({
        message: "Success",
      }),
    );

    const response = await httpClient<{ message: string }>("/health");

    expect(response).toEqual({
      message: "Success",
    });
  });

  it("should send JSON body and default GET method when method is not provided", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ ok: true }));

    await httpClient("/test");

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/test"),
      expect.objectContaining({
        method: "GET",
        body: undefined,
      }),
    );
  });

  it("should send POST body as JSON", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ created: true }));

    await httpClient<{ created: boolean }, { name: string }>("/users", {
      method: "POST",
      body: {
        name: "Erica",
      },
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/users"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "Erica",
        }),
      }),
    );
  });

  it("should add Authorization header when token is provided", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse({ ok: true }));

    await httpClient("/protected", {
      token: "jwt-token",
    });

    const [, requestOptions] = fetchSpy.mock.calls[0];

    const headers = requestOptions?.headers as Headers;

    expect(headers.get("Authorization")).toBe("Bearer jwt-token");
  });

  it("should throw backend message when response has message", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(
        {
          message: "Email already registered",
        },
        409,
      ),
    );

    await expect(httpClient("/auth/register")).rejects.toThrow(
      "Email already registered",
    );
  });

  it("should throw backend error when response has error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(
        {
          error: "Invalid credentials",
        },
        401,
      ),
    );

    await expect(httpClient("/auth/login")).rejects.toThrow(
      "Invalid credentials",
    );
  });

  it("should throw default message for server errors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(
        {
          message: "Internal stack trace should not be exposed",
        },
        500,
      ),
    );

    await expect(httpClient("/server-error")).rejects.toThrow(
      "The server is temporarily unavailable. Please try again later.",
    );
  });

  it("should throw connection error when fetch fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new Error("Network error"),
    );

    await expect(httpClient("/offline")).rejects.toThrow(
      "Unable to connect to the server. Please check if the backend is running.",
    );
  });

  it("should return null when success response is not JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockTextResponse("plain text"),
    );

    const response = await httpClient<null>("/plain-text");

    expect(response).toBeNull();
  });

  it("should expose status and details through HttpError", async () => {
    const details = {
      error: "Invalid credentials",
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(details, 401),
    );

    try {
      await httpClient("/auth/login");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(401);
      expect((error as HttpError).details).toEqual(details);
    }
  });
});