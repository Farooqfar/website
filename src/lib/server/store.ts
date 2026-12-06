import "server-only";
import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/server/data-dir";
import { redis, redisEnabled } from "@/lib/server/redis";
import { createSeed, STORE_VERSION } from "@/lib/server/seed";
import type {
  ActivityEntry,
  AiSettings,
  CatalogData,
  Coupon,
  Customer,
  CustomerPrice,
  Enquiry,
  Order,
  PriceListInfo,
  ProductEdit,
  ProductModel,
  Quote,
  ShippingZone,
  SiteContent,
  Staff,
  StoreSettings,
} from "@/lib/store/types";
import { priceListDiscount, type PriceList } from "@/lib/store/types";

// The shop's working data (orders, customers, staff, admin changes) as one
// JSON document:
// - in Redis when it's set up (on Vercel, see redis.ts), shared by every server;
// - otherwise in store.json in DATA_DIR (.data locally, git-ignored), read
//   from memory and reloaded only when the file changes.
// PostgreSQL replaces this in weeks 3–9; callers only use readStore() and
// mutateStore(), so they won't change.

export type CustomerRecord = Customer & {
  passwordHash: string;
  verifyToken?: string; // hashed
  resetToken?: { hash: string; expiresAt: number };
};
export type StaffRecord = Staff & {
  passwordHash: string;
  // An invite link sets the first password (hashed, with an expiry)
  inviteToken?: { hash: string; expiresAt: number };
};

export type StoreData = {
  version: number;
  nextOrder: number;
  nextQuote: number;
  orders: Order[];
  quotes: Quote[];
  enquiries: Enquiry[];
  customers: CustomerRecord[];
  staff: StaffRecord[];
  productEdits: Record<string, ProductEdit>;
  // Categories, sub-categories and products added or changed in the admin
  // (missing in files saved before it existed)
  catalog?: CatalogData;
  // Units in stock by product slug; checkout takes sold units off
  stock: Record<string, number>;
  priceLists: PriceListInfo[];
  customerPrices: CustomerPrice[];
  models: ProductModel[];
  ai: AiSettings;
  content: SiteContent;
  coupons: Coupon[];
  shipping: ShippingZone[];
  settings: StoreSettings;
  activity: ActivityEntry[];
};

// ------------------------------------------------------------- file (local)

const FILE = path.join(DATA_DIR, "store.json");

// mtimeMs is MEMORY_ONLY when the folder can't be written: the data then
// lives in this server's memory until it restarts, instead of the shop failing.
const MEMORY_ONLY = -1;
type Cache = { mtimeMs: number; data: StoreData };
type RedisCache = { rev: number; data: StoreData; checkedAt: number };
const g = globalThis as typeof globalThis & { __anStore?: Cache; __anRedisStore?: RedisCache };

const readOnlyCodes = new Set(["EROFS", "EACCES", "EPERM"]);

function writeFile(data: StoreData) {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(data));
    renameSync(tmp, FILE);
    g.__anStore = { mtimeMs: statSync(FILE).mtimeMs, data };
  } catch (error) {
    if (!readOnlyCodes.has((error as NodeJS.ErrnoException).code ?? "")) throw error;
    if (g.__anStore?.mtimeMs !== MEMORY_ONLY) {
      console.warn(`[store] ${DATA_DIR} can't be written, so the shop data is kept in memory only`);
    }
    g.__anStore = { mtimeMs: MEMORY_ONLY, data };
  }
}

function readFile(): StoreData {
  if (g.__anStore?.mtimeMs === MEMORY_ONLY) return g.__anStore.data;
  let mtimeMs: number;
  try {
    mtimeMs = statSync(FILE).mtimeMs;
  } catch {
    const seeded = createSeed();
    writeFile(seeded);
    return seeded;
  }
  if (g.__anStore?.mtimeMs === mtimeMs && g.__anStore.data.version === STORE_VERSION) return g.__anStore.data;
  const data = JSON.parse(readFileSync(FILE, "utf8")) as StoreData;
  if (data.version !== STORE_VERSION) {
    const seeded = createSeed();
    writeFile(seeded);
    return seeded;
  }
  g.__anStore = { mtimeMs, data };
  return data;
}

// ------------------------------------------------------- Redis (on Vercel)
// The whole store is one JSON value, with a revision number beside it. Each
// server keeps the last copy it read and asks only for the revision (a few
// bytes) before using it, so every server sees every change.

const DATA_KEY = "an:store";
const REV_KEY = "an:store:rev";
// Reads within this many ms share one revision check (one request often
// reads the store several times)
const FRESH_MS = 100;
// Saves only if nobody else saved since we read, so two servers changing
// the data at once can't overwrite each other. Returns the new revision, or
// -1 when someone else got there first.
const SAVE_IF_UNCHANGED = `if (redis.call('GET', KEYS[2]) or '0') ~= ARGV[1] then return -1 end
redis.call('SET', KEYS[1], ARGV[2])
return redis.call('INCR', KEYS[2])`;

async function saveRedis(expectedRev: number, data: StoreData): Promise<boolean> {
  const rev = await redis<number>("EVAL", SAVE_IF_UNCHANGED, 2, DATA_KEY, REV_KEY, expectedRev, JSON.stringify(data));
  if (rev === -1) return false;
  g.__anRedisStore = { rev, data, checkedAt: Date.now() };
  return true;
}

async function readRedis(fresh = false): Promise<RedisCache> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const cached = g.__anRedisStore;
    if (!fresh && cached && Date.now() - cached.checkedAt < FRESH_MS) return cached;
    const rev = Number((await redis<string | null>("GET", REV_KEY)) ?? 0);
    if (cached && cached.rev === rev) {
      cached.checkedAt = Date.now();
      return cached;
    }
    const [savedRev, raw] = await redis<[string | null, string | null]>("MGET", REV_KEY, DATA_KEY);
    const data = raw ? (JSON.parse(raw) as StoreData) : null;
    if (data && data.version === STORE_VERSION) {
      g.__anRedisStore = { rev: Number(savedRev ?? 0), data, checkedAt: Date.now() };
      return g.__anRedisStore;
    }
    // Empty, or saved by an older STORE_VERSION: start from the seed
    if (await saveRedis(Number(savedRev ?? 0), createSeed())) return g.__anRedisStore!;
  }
  throw new Error("[store] couldn't read the shop data from Redis");
}

// ------------------------------------------------------------------ API

export async function readStore(): Promise<StoreData> {
  return redisEnabled ? (await readRedis()).data : readFile();
}

// Changes the data and saves it. The callback gets a copy, so a thrown error
// leaves the stored data untouched. With Redis it may run again on a fresh
// copy if another server saved first, so it must only change the draft.
export async function mutateStore<T>(change: (data: StoreData) => T): Promise<T> {
  if (!redisEnabled) {
    const draft = structuredClone(readFile());
    const result = change(draft);
    writeFile(draft);
    return result;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await readRedis(true);
    const draft = structuredClone(current.data);
    const result = change(draft);
    if (await saveRedis(current.rev, draft)) return result;
  }
  throw new Error("[store] the shop data is busy, try again");
}

// Discount off retail for a price list, as staff set it under Pricing
export function discountIn(data: StoreData, list: PriceList): number {
  return data.priceLists.find((l) => l.id === list)?.discount ?? priceListDiscount[list];
}

export async function listDiscount(list: PriceList): Promise<number> {
  return discountIn(await readStore(), list);
}

export function logActivity(data: StoreData, who: string, what: string) {
  data.activity.unshift({ at: new Date().toISOString(), who, what });
  data.activity.length = Math.min(data.activity.length, 200);
}

// Strips password fields before anything leaves the server
export function publicCustomer(record: CustomerRecord): Customer {
  const { passwordHash: _p, verifyToken: _v, resetToken: _r, ...rest } = record;
  void _p;
  void _v;
  void _r;
  return rest;
}

export function publicStaff(record: StaffRecord): Staff {
  const { passwordHash: _p, inviteToken: _i, ...rest } = record;
  void _p;
  void _i;
  return rest;
}
