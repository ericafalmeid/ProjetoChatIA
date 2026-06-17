import { httpClient } from "../http/httpClient";
import type {
  AuthSession,
  AuthUser,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
} from "./auth.types";

type JwtPayload = {
  userId?: string;
  sub?: string;
  id?: string;
  email?: string;
  role?: string;
};

function decodeJwtPayload(token: string): JwtPayload {
  try {
    const [, payload] = token.split(".");

    if (!payload) {
      return {};
    }

    const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");

    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      "=",
    );

    const decodedPayload = atob(paddedPayload);

    return JSON.parse(decodedPayload) as JwtPayload;
  } catch {
    return {};
  }
}

function buildUserFromToken(token: string, emailFromLogin: string): AuthUser {
  const payload = decodeJwtPayload(token);

  const email = payload.email ?? emailFromLogin;
  const name = email.split("@")[0] || "Authenticated User";

  return {
    id: payload.userId ?? payload.sub ?? payload.id ?? email,
    name,
    email,
    role: payload.role,
  };
}

function normalizeLoginResponse(
  response: LoginResponse,
  emailFromLogin: string,
): AuthSession {
  if (response.user) {
    return {
      token: response.token,
      user: response.user,
    };
  }

  return {
    token: response.token,
    user: buildUserFromToken(response.token, emailFromLogin),
  };
}

export const authService = {
  async login(payload: LoginPayload) {
    const response = await httpClient<LoginResponse, LoginPayload>(
      "/api/auth/login",
      {
        method: "POST",
        body: payload,
      },
    );

    return normalizeLoginResponse(response, payload.email);
  },

  register(payload: RegisterPayload) {
    return httpClient<RegisterResponse, RegisterPayload>("/api/auth/register", {
      method: "POST",
      body: payload,
    });
  },
};