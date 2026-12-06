// Browser side of the API: one fetch wrapper for every request.
// - same-origin only, cookies included, never cached by the browser
// - writes send JSON plus the session's CSRF token
// - errors become ApiRequestError with the server's message and field errors

export type FieldErrors = Record<string, string[] | undefined>;

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: FieldErrors,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 15_000;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!path.startsWith("/api/")) throw new Error("API paths must start with /api/");
  const signal = init.signal ?? AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      signal,
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json", ...init.headers },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiRequestError(0, "network", "We couldn't reach the server. Check your connection and try again.");
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const e = body?.error;
    throw new ApiRequestError(
      response.status,
      e?.code ?? "http_error",
      e?.message ?? "Something went wrong. Try again.",
      e?.fields,
    );
  }
  return body as T;
}

export function apiGet<T>(path: string, signal?: AbortSignal) {
  return request<T>(path, { method: "GET", signal });
}

// Writes carry the session's CSRF token (from GET /api/session)
export function apiSend<T>(
  method: "POST" | "PATCH" | "DELETE",
  path: string,
  body: unknown,
  csrfToken: string,
) {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken },
    body: JSON.stringify(body),
  });
}

// Uploads a picture (multipart, field "file") with the session's CSRF token
export function apiUpload<T>(path: string, file: File, csrfToken: string) {
  const body = new FormData();
  body.append("file", file);
  return request<T>(path, {
    method: "POST",
    headers: { "x-csrf-token": csrfToken },
    body,
    signal: AbortSignal.timeout(60_000),
  });
}
