import { afterEach, describe, expect, it, vi } from "vitest";
import { authService } from "./auth.service";
import {
  makeJwt,
  makeLoginPayload,
  makeRegisterPayload,
  makeRegisterResponse,
} from "../../test/builders/auth.builders";

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

describe("auth.service", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should login and normalize backend response when it returns token only", async () => {
    const payload = makeLoginPayload();

    const token = makeJwt({
      userId: "user-1",
      email: payload.email,
      role: "REGISTERED",
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({
        message: "Login successful",
        token,
      }),
    );

    const session = await authService.login(payload);

    expect(session.token).toBe(token);
    expect(session.user).toEqual({
      id: "user-1",
      name: "erica.teste",
      email: "erica.teste@gmail.com",
      role: "REGISTERED",
    });
  });

  it("should call login endpoint through gateway", async () => {
    const payload = makeLoginPayload();

    const token = makeJwt({
      userId: "user-1",
      email: payload.email,
      role: "REGISTERED",
    });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          message: "Login successful",
          token,
        }),
      );

    await authService.login(payload);

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/login"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
  });

  it("should register a user through gateway", async () => {
    const payload = makeRegisterPayload();
    const response = makeRegisterResponse();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse(response, 201));

    const result = await authService.register(payload);

    expect(result).toEqual(response);

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/register"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
  });

  it("should throw backend error when login credentials are invalid", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(
        {
          error: "Invalid credentials",
        },
        401,
      ),
    );

    await expect(
      authService.login(
        makeLoginPayload({
          email: "wrong@email.com",
          password: "wrong-password",
        }),
      ),
    ).rejects.toThrow("Invalid credentials");
  });

  it("should throw backend error when register email already exists", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(
        {
          error: "Email already registered",
        },
        409,
      ),
    );

    await expect(authService.register(makeRegisterPayload())).rejects.toThrow(
      "Email already registered",
    );
  });
});