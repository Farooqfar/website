import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redis, redisEnabled } from "@/lib/server/redis";
import type { DeliveryRegion, Selection, VatMode } from "@/lib/session/types";

// Anonymous shopper sessions.
//
// The browser holds only a random id in an httpOnly cookie, signed with
// SESSION_SECRET (HMAC-SHA256), so it can't be read by scripts or forged.
// The data lives on the server: in Redis when it's set up (on Vercel, see
// redis.ts), shared by every server; otherwise in this server's memory,
// which resets when it restarts (fine for local development).
//
// CSRF: every write must send the token from GET /api/session in the
// x-csrf-token header. The token is an HMAC of the session id, so it can't be
// guessed, and other sites can't read it because the API sends no CORS
// headers.

const COOKIE = process.env.NODE_ENV === "production" ? "__Host-an_sid" : "an_sid";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const MAX_SESSIONS = 10_000;

export type StoredLine = {
  id: string;
  slug: string;
  quantity: number;
  selection: Selection;
};

export type SessionData = {
  id: string;
  basket: StoredLine[];
  saved: string[];
  compare: string[];
  preferences: { vat: VatMode; region: DeliveryRegion };
  quotes: { reference: string; slug: string; createdAt: number }[];
  // Orders placed from this browser, so a guest can open their confirmation
  orders?: string[];
  // Signed-in customer (storefront and B2B portal) and staff member (admin)
  customerId?: string;
  staffId?: string;
  touchedAt: number;
};

type Globals = typeof globalThis & {
  __anSessions?: Map<string, SessionData>;
  __anDevSecret?: string;
};
const g = globalThis as Globals;
const store = (g.__anSessions ??= new Map());

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  }
  // Development without a secret: a random one per server start
  return (g.__anDevSecret ??= randomBytes(32).toString("hex"));
}

const hmac = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function readId(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  const dot = cookieValue.lastIndexOf(".");
  if (dot < 1) return null;
  const id = cookieValue.slice(0, dot);
  const signature = cookieValue.slice(dot + 1);
  if (!UUID.test(id) || !safeEqual(signature, hmac(`sid:${id}`))) return null;
  return id;
}

function blank(id: string): SessionData {
  return {
    id,
    basket: [],
    saved: [],
    compare: [],
    preferences: { vat: "ex", region: "uk" },
    quotes: [],
    touchedAt: Date.now(),
  };
}

// Keeps the Map in least-recently-used order and bounded in size
function touch(session: SessionData) {
  session.touchedAt = Date.now();
  store.delete(session.id);
  store.set(session.id, session);
  if (store.size > MAX_SESSIONS) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  return session;
}

function expired(session: SessionData) {
  return Date.now() - session.touchedAt > MAX_AGE_SECONDS * 1000;
}

// ----------------------------------------------------------------- Redis
// Each session is one JSON value that expires MAX_AGE_SECONDS after its last
// change. API routes change the session object in place, so handle() (in
// security.ts) runs every route inside withSessionSaving(), which saves the
// sessions the route loaded and changed once it has finished. Within one
// request the same id always gives the same object.

type Loaded = { session: SessionData; saved: string };
const loaded = new AsyncLocalStorage<Map<string, Loaded>>();
const redisKey = (id: string) => `an:session:${id}`;

// What's worth saving: touchedAt changes on every read
function contents(session: SessionData) {
  const { touchedAt: _t, ...rest } = session;
  void _t;
  return JSON.stringify(rest);
}

function track(session: SessionData) {
  loaded.getStore()?.set(session.id, { session, saved: contents(session) });
  return session;
}

function saveRedis(session: SessionData) {
  return redis("SET", redisKey(session.id), JSON.stringify({ ...session, touchedAt: Date.now() }), "EX", MAX_AGE_SECONDS);
}

async function loadRedis(id: string): Promise<SessionData> {
  const same = loaded.getStore()?.get(id);
  if (same) return same.session;
  const raw = await redis<string | null>("GET", redisKey(id));
  // A valid cookie whose data expired gets a fresh basket. A blank session
  // isn't saved until something is put in it.
  const session = raw ? { ...(JSON.parse(raw) as SessionData), id, touchedAt: Date.now() } : blank(id);
  return track(session);
}

export async function withSessionSaving<T>(run: () => Promise<T>): Promise<T> {
  if (!redisEnabled) return run();
  const sessions = new Map<string, Loaded>();
  try {
    return await loaded.run(sessions, run);
  } finally {
    const changed = [...sessions.values()].filter(({ session, saved }) => contents(session) !== saved);
    await Promise.all(changed.map(({ session }) => saveRedis(session)));
  }
}

// ------------------------------------------------------------------ API

// The current session, or null when the browser has no valid cookie.
export async function readSession(): Promise<SessionData | null> {
  const jar = await cookies();
  // Sessions expire by the clock, so this always runs at request time, never
  // in a prerender (cacheComponents treats Date.now() as unstable otherwise)
  await connection();
  const id = readId(jar.get(COOKIE)?.value);
  if (!id) return null;
  if (redisEnabled) return loadRedis(id);
  const existing = store.get(id);
  // A valid cookie whose data was lost (server restart) gets a fresh basket
  return touch(existing && !expired(existing) ? existing : blank(id));
}

// Only Route Handlers and Server Actions may call this: it can set a cookie.
export async function getOrCreateSession(): Promise<SessionData> {
  const current = await readSession();
  if (current) return current;
  const id = randomUUID();
  const jar = await cookies();
  jar.set(COOKIE, `${id}.${hmac(`sid:${id}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return redisEnabled ? track(blank(id)) : touch(blank(id));
}

export function csrfTokenFor(session: SessionData) {
  return hmac(`csrf:${session.id}`);
}

export function isValidCsrf(session: SessionData, token: string | null) {
  return !!token && safeEqual(token, csrfTokenFor(session));
}


// Gives the session a new id (and cookie) while keeping its contents. Called
// when someone signs in or out, so an id seen before sign-in is worthless
// afterwards (session fixation).
export async function rotateSession(session: SessionData): Promise<SessionData> {
  const id = randomUUID();
  let next: SessionData;
  if (redisEnabled) {
    loaded.getStore()?.delete(session.id);
    next = { ...session, id, touchedAt: Date.now() };
    await Promise.all([redis("DEL", redisKey(session.id)), saveRedis(next)]);
    track(next);
  } else {
    store.delete(session.id);
    next = touch({ ...session, id });
  }
  const jar = await cookies();
  jar.set(COOKIE, `${id}.${hmac(`sid:${id}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return next;
}
