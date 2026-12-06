import "server-only";
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { hashToken, newToken } from "@/lib/server/password";
import { rotateSession, type SessionData } from "@/lib/server/session";
import { readStore, type CustomerRecord } from "@/lib/server/store";

// Customer accounts: look-ups, sign-in and the one-time links for email
// verification and password reset.
//
// Email isn't connected yet (the provider arrives with the NestJS API), so
// links are written to the server log, and in development they're also
// returned to the browser so the flow can be tried end to end.

export const RESET_TTL_MS = 60 * 60 * 1000;

export async function findCustomerByEmail(email: string): Promise<CustomerRecord | undefined> {
  const needle = email.trim().toLowerCase();
  return (await readStore()).customers.find((c) => c.email.toLowerCase() === needle);
}

export async function findCustomerByResetToken(token: string): Promise<CustomerRecord | undefined> {
  const hash = hashToken(token);
  return (await readStore()).customers.find((c) => c.resetToken?.hash === hash && c.resetToken.expiresAt > Date.now());
}

export async function findCustomerByVerifyToken(token: string): Promise<CustomerRecord | undefined> {
  const hash = hashToken(token);
  return (await readStore()).customers.find((c) => c.verifyToken === hash);
}

export const newCustomerId = () => `c-${randomUUID().slice(0, 8)}`;

// A new session id on every sign-in and sign-out (session fixation)
export async function signIn(session: SessionData, customerId: string) {
  const next = await rotateSession(session);
  next.customerId = customerId;
  return next;
}

export async function signOut(session: SessionData) {
  const next = await rotateSession(session);
  delete next.customerId;
  return next;
}

// Only paths on this site, never another origin ("//evil.example")
export function safeNext(value: string | null | undefined, fallback: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

// Where a customer lands after signing in
export function homeFor(customer: Pick<CustomerRecord, "type" | "status">) {
  if (customer.type === "trade") return customer.status === "active" ? "/trade" : "/trade/login?pending=1";
  return "/account";
}

export function oneTimeLink(req: NextRequest, path: string, kind: string) {
  const { token, hash } = newToken();
  const url = `${req.nextUrl.origin}${path}${path.includes("?") ? "&" : "?"}token=${token}`;
  if (process.env.NODE_ENV === "production") {
    // Never log a live token: until email is connected the link only exists here
    console.warn(`[accounts] ${kind} link created, but email isn't connected yet`);
    return { hash, url, devLink: undefined };
  }
  console.info(`[accounts] ${kind} link: ${url}`);
  return { hash, url, devLink: url };
}
