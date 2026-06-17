import type {
  AuthSession,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
} from "../../services/auth/auth.types";

export function makeAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: "user-1",
    name: "Erica Teste",
    email: "erica.teste@gmail.com",
    role: "REGISTERED",
    ...overrides,
  };
}

export function makeAuthSession(
  overrides: Partial<AuthSession> = {},
): AuthSession {
  return {
    token: "valid-token",
    user: makeAuthUser(),
    ...overrides,
  };
}

export function makeLoginPayload(
  overrides: Partial<LoginPayload> = {},
): LoginPayload {
  return {
    email: "erica.teste@gmail.com",
    password: "123456",
    ...overrides,
  };
}

export function makeRegisterPayload(
  overrides: Partial<RegisterPayload> = {},
): RegisterPayload {
  return {
    name: "Erica Teste",
    email: "erica.teste@gmail.com",
    password: "123456",
    ...overrides,
  };
}

export function makeRegisterResponse(
  overrides: Partial<RegisterResponse> = {},
): RegisterResponse {
  return {
    message: "User registered successfully",
    user: makeAuthUser(),
    ...overrides,
  };
}

export function makeJwt(payload: Record<string, unknown>) {
  const header = window.btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = window.btoa(JSON.stringify(payload));

  return `${header}.${body}.signature`;
}