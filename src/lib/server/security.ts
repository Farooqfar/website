import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { isValidCsrf, readSession, withSessionSaving, type SessionData } from "@/lib/server/session";
import { siteConfig } from "@/config/site";

// Shared guards for the API routes.

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string[] | undefined>,
    public headers?: Record<string, string>,
  ) {
    super(message);
  }
}

type CachePolicy = "no-store" | "catalog";

const cacheHeader: Record<CachePolicy, string> = {
  // Anything tied to a session
  "no-store": "private, no-store",
  // Public catalogue data: browsers keep it a minute, CDNs a bit longer
  catalog: "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
};

export function json(data: unknown, { status = 200, cache = "no-store" as CachePolicy } = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": cacheHeader[cache] } });
}

// Runs a handler and turns any thrown error into a JSON error response.
// Unexpected errors are logged on the server and never shown in detail.
export async function handle(run: () => Promise<Response>): Promise<Response> {
  try {
    // Saves any session the route changed (Redis only, see session.ts)
    return await withSessionSaving(run);
  } catch (error) {
    // Let Next.js's own control-flow errors through (for example the signal
    // that stops prerendering when a handler reads the request)
    unstable_rethrow(error);
    if (error instanceof ApiError) {
      return Response.json(
        { error: { code: error.code, message: error.message, fields: error.fields } },
        {
          status: error.status,
          headers: { "Cache-Control": "private, no-store", ...error.headers },
        },
      );
    }
    console.error("[api] unexpected error", error);
    return Response.json(
      { error: { code: "server_error", message: "Something went wrong on our side. Try again." } },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}

// ------------------------------------------------------------- origin check

const allowedOrigins = new Set([new URL(siteConfig.url).origin]);

// Writes must come from this site's own pages. Browsers always send Origin
// on fetch POST/PATCH/DELETE, and Sec-Fetch-Site on modern versions.
export function assertSameOrigin(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") {
    throw new ApiError(403, "cross_site", "Requests from other sites aren't allowed.");
  }
  const origin = req.headers.get("origin");
  if (!origin) {
    if (site === "same-origin") return;
    throw new ApiError(403, "missing_origin", "Requests from other sites aren't allowed.");
  }
  if (origin !== req.nextUrl.origin && !allowedOrigins.has(origin)) {
    throw new ApiError(403, "cross_site", "Requests from other sites aren't allowed.");
  }
}

// ------------------------------------------------------------- rate limiting

type Bucket = { count: number; resetAt: number };
const g = globalThis as typeof globalThis & { __anRate?: Map<string, Bucket> };
const buckets = (g.__anRate ??= new Map());

// The first address in X-Forwarded-For is only trustworthy behind a proxy
// that sets it (Vercel, a load balancer). Fine for this in-memory limiter;
// production uses Redis keyed the same way.
function clientKey(req: NextRequest) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}

export function rateLimit(req: NextRequest, name: string, limit: number, windowMs: number) {
  const key = `${name}:${clientKey(req)}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 50_000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    throw new ApiError(
      429,
      "rate_limited",
      `Too many requests. Try again in ${retryAfter} seconds.`,
      undefined,
      { "Retry-After": String(retryAfter) },
    );
  }
}

// ----------------------------------------------------------- JSON bodies

const MAX_BODY_BYTES = 16 * 1024;

export async function readJson<S extends z.ZodType>(
  req: NextRequest,
  schema: S,
  maxBytes = MAX_BODY_BYTES,
): Promise<z.output<S>> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    throw new ApiError(415, "unsupported_type", "Send the request as JSON.");
  }
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new ApiError(413, "too_large", "The request is too large.");

  // Count the bytes as they arrive: Content-Length can be missing or wrong
  const reader = req.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, "too_large", "The request is too large.");
      }
      chunks.push(value);
    }
  }

  let body: unknown;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(400, "invalid_json", "The request isn't valid JSON.");
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    // Errors keyed by field path ("email", "shipping.postcode"), so nested
    // forms like addresses can show each message under its own field
    const fields: Record<string, string[]> = {};
    const general: string[] = [];
    for (const issue of result.error.issues) {
      if (!issue.path.length) general.push(issue.message);
      else (fields[issue.path.join(".")] ??= []).push(issue.message);
    }
    throw new ApiError(
      422,
      "invalid_input",
      Object.keys(fields).length ? "Check the highlighted fields." : (general[0] ?? "Check the form and try again."),
      Object.keys(fields).length ? fields : undefined,
    );
  }
  return result.data;
}

// --------------------------------------------------------- write guard

// Every write goes through this: same origin, within its rate limit, an
// existing session and a matching CSRF token.
export async function guardWrite(
  req: NextRequest,
  name: string,
  { limit = 60, windowMs = 60_000 } = {},
): Promise<SessionData> {
  assertSameOrigin(req);
  rateLimit(req, name, limit, windowMs);
  const session = await readSession();
  if (!session) {
    throw new ApiError(401, "no_session", "Your session has expired. Refresh the page and try again.");
  }
  if (!isValidCsrf(session, req.headers.get("x-csrf-token"))) {
    throw new ApiError(403, "bad_csrf", "Your session has expired. Refresh the page and try again.");
  }
  return session;
}
