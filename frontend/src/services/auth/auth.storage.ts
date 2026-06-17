import type { AuthSession } from "./auth.types";

const AUTH_STORAGE_KEY = "pixpro.auth.session";

function isValidAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const session = value as AuthSession;

  const hasValidToken =
    typeof session.token === "string" &&
    session.token.length > 0 &&
    !session.token.startsWith("temporary-");

  const hasValidUser =
    typeof session.user?.id === "string" &&
    typeof session.user?.name === "string" &&
    typeof session.user?.email === "string";

  return hasValidToken && hasValidUser;
}

export function saveAuthSession(session: AuthSession) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function getAuthSession(): AuthSession | null {
  const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

  if (!storedSession) {
    return null;
  }

  try {
    const parsedSession = JSON.parse(storedSession);

    if (!isValidAuthSession(parsedSession)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }

    return parsedSession;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}