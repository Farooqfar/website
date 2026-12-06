import "server-only";
import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/server/data-dir";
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

// The shop's working data in one JSON file (store.json in DATA_DIR: .data
// locally, git-ignored; the temp folder on serverless hosts, see data-dir.ts).
// Reads come from memory and reload only when the file changes, so every
// part of the server (pages, API routes) sees the same data. Writes replace
// the file in one step. PostgreSQL replaces this in weeks 3–9; callers only
// use readStore() and mutateStore(), so they won't change.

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

const FILE = path.join(DATA_DIR, "store.json");

// mtimeMs is MEMORY_ONLY when the folder can't be written: the data then
// lives in this server's memory until it restarts, instead of the shop failing.
const MEMORY_ONLY = -1;
type Cache = { mtimeMs: number; data: StoreData };
const g = globalThis as typeof globalThis & { __anStore?: Cache };

const readOnlyCodes = new Set(["EROFS", "EACCES", "EPERM"]);

function write(data: StoreData) {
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

export function readStore(): StoreData {
  if (g.__anStore?.mtimeMs === MEMORY_ONLY) return g.__anStore.data;
  let mtimeMs: number;
  try {
    mtimeMs = statSync(FILE).mtimeMs;
  } catch {
    const seeded = createSeed();
    write(seeded);
    return seeded;
  }
  if (g.__anStore?.mtimeMs === mtimeMs && g.__anStore.data.version === STORE_VERSION) return g.__anStore.data;
  const data = JSON.parse(readFileSync(FILE, "utf8")) as StoreData;
  if (data.version !== STORE_VERSION) {
    const seeded = createSeed();
    write(seeded);
    return seeded;
  }
  g.__anStore = { mtimeMs, data };
  return data;
}

// Changes the data and saves it. The callback gets a copy, so a thrown error
// leaves the stored data untouched.
export function mutateStore<T>(change: (data: StoreData) => T): T {
  const draft = structuredClone(readStore());
  const result = change(draft);
  write(draft);
  return result;
}

// Discount off retail for a price list, as staff set it under Pricing
export function listDiscount(list: PriceList): number {
  return readStore().priceLists.find((l) => l.id === list)?.discount ?? priceListDiscount[list];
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
