
import { env } from "../config/env";
import { adminSession } from "./auth.session";

export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(
    message: string,
    status: number,
    details?: unknown,
  ) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

interface ApiRequestOptions extends RequestInit {
  authenticated?: boolean;
}

function getErrorMessage(
  data: unknown,
  fallback: string,
): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }

  return fallback;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    authenticated = true,
    headers: customHeaders,
    ...requestOptions
  } = options;

  const headers = new Headers(customHeaders);

  headers.set("Accept", "application/json");

  if (
    requestOptions.body &&
    !(requestOptions.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  // Capture the token used by this specific request.
  const requestToken = authenticated
    ? adminSession.getToken()
    : null;

  if (authenticated) {
    if (!requestToken) {
      throw new ApiError(
        "Authentication required. Please sign in.",
        401,
      );
    }

    headers.set(
      "Authorization",
      `Bearer ${requestToken}`,
    );
  }

  const path = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const baseUrl = env.API_BASE_URL.replace(/\/+$/, "");

  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...requestOptions,
      headers,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      throw error;
    }

    throw new ApiError(
      "Unable to connect to the server.",
      0,
    );
  }

  const contentType =
    response.headers.get("content-type") || "";

  const data: unknown = contentType.includes(
    "application/json",
  )
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    // Only invalidate the session that actually failed.
    if (
      response.status === 401 &&
      authenticated &&
      requestToken &&
      adminSession.getToken() === requestToken &&
      !requestOptions.signal?.aborted
    ) {
      adminSession.clear();

      window.dispatchEvent(
        new Event("bookora:admin-unauthorized"),
      );
    }

    throw new ApiError(
      getErrorMessage(
        data,
        `Request failed (${response.status})`,
      ),
      response.status,
      data,
    );
  }

  return data as T;
}
