import { createHmac, timingSafeEqual } from "node:crypto";

// Preview lock: while PREVIEW_PASSWORD is set, the whole site asks for that
// password first and tells search engines not to index anything. It is for
// sharing the unfinished site with the client; leave it empty in development
// and remove it on launch day. Used by src/proxy.ts (the gate), the
// /preview page (the password form) and /api/preview (which checks it).

export const PREVIEW_COOKIE = "an_preview";
export const PREVIEW_PAGE = "/preview";
export const PREVIEW_API = "/api/preview";
// How long a browser stays unlocked
export const PREVIEW_MAX_AGE = 60 * 60 * 24 * 30;

export function previewPassword() {
  return process.env.PREVIEW_PASSWORD?.trim() || null;
}

// The cookie holds a keyed hash of the password, never the password itself.
// Changing the password changes the hash, so everyone has to enter the new one.
export function previewToken(password: string) {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(`preview:${password}`)
    .digest("base64url");
}

// Compares in constant time, so the answer time gives nothing away
export function sameToken(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Where to go after the password: only a path on this site, never the
// preview page itself or another host ("//evil.example", "/\evil.example")
export function safeNext(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value === PREVIEW_PAGE || value.startsWith(`${PREVIEW_PAGE}?`) || value.startsWith(PREVIEW_API)) return "/";
  return value;
}
