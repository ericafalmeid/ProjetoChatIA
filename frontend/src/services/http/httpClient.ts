export class HttpError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details: unknown = null) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  "https://localhost:3001";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type RequestOptions<TBody> = {
  method?: HttpMethod;
  body?: TBody;
  token?: string | null;
};

function getDefaultErrorMessage(status: number) {
  if (status === 400) {
    return "Please check the information and try again.";
  }

  if (status === 401) {
    return "Invalid email or password.";
  }

  if (status === 403) {
    return "You do not have permission to complete this action.";
  }

  if (status === 404) {
    return "The requested service is currently unavailable.";
  }

  if (status === 409) {
    return "This information already exists.";
  }

  if (status >= 500) {
    return "The server is temporarily unavailable. Please try again later.";
  }

  return "Unable to complete the request. Please try again.";
}

function shouldUseBackendMessage(status: number) {
  return status === 400 || status === 401 || status === 403 || status === 409;
}

async function parseResponseBody(response: Response) {
  const contentType = response.headers.get("content-type");
  const hasJson = contentType?.includes("application/json");

  if (!hasJson) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getBackendMessage(data: unknown): string | null {
  if (!data || typeof data !== "object") {
    return null;
  }

  const responseData = data as {
    message?: unknown;
    error?: unknown;
  };

  if (typeof responseData.message === "string") {
    return responseData.message;
  }

  if (typeof responseData.error === "string") {
    return responseData.error;
  }

  return null;
}

export async function httpClient<TResponse, TBody = unknown>(
  path: string,
  options: RequestOptions<TBody> = {},
): Promise<TResponse> {
  const headers = new Headers({
    Accept: "application/json",
    "Content-Type": "application/json",
  });

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new HttpError(
      "Unable to connect to the server. Please check if the backend is running.",
      0,
    );
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    const backendMessage = getBackendMessage(data);

    const message =
      backendMessage && shouldUseBackendMessage(response.status)
        ? backendMessage
        : getDefaultErrorMessage(response.status);

    throw new HttpError(message, response.status, data);
  }

  return data as TResponse;
}