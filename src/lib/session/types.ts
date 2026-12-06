import { z } from "zod";
import { slugSchema } from "@/lib/catalog/query";
import type { Image, PriceUnit, ProductSummary } from "@/lib/catalog/types";

// What the browser knows about its session. GET /api/session returns it and
// every mutation returns the updated copy, so TanStack Query can replace its
// cache entry with the response.

export type VatMode = "ex" | "inc";
export type DeliveryRegion = "uk" | "eu" | "world";

export const deliveryRegions: Record<DeliveryRegion, { label: string; extraWeeks: number }> = {
  uk: { label: "UK delivery", extraWeeks: 0 },
  eu: { label: "EU delivery", extraWeeks: 1 },
  world: { label: "Worldwide delivery", extraWeeks: 2 },
};

// The configurator choices, by option group
export const selectionSchema = z
  .object({
    colour: z.string().max(12),
    rollWidth: z.string().max(40),
    rollQuantity: z.string().max(40),
    slider: z.string().max(40),
    sliderQuantity: z.string().max(40),
    topStopper: z.string().max(40),
    bottomStopper: z.string().max(40),
    // Threads, hook and loop, ribbons and other ranges
    size: z.string().max(40),
    style: z.string().max(40),
    putUp: z.string().max(40),
  })
  .partial()
  .strict();

export type Selection = z.infer<typeof selectionSchema>;

export type BasketLine = {
  id: string;
  slug: string;
  name: string;
  image: Image;
  unit: PriceUnit;
  quantity: number;
  unitPrice: number; // ex VAT, from the tier for this quantity
  lineTotal: number; // ex VAT
  selection: Selection;
  details: string[]; // readable selection: "Tape colour: 580 Jet Black"
};

export type Basket = {
  lines: BasketLine[];
  count: number; // number of lines, shown on the header badge
  subtotal: number; // ex VAT
  vat: number;
  total: number; // inc VAT
};

// The signed-in customer, as the header, checkout and portals need it
export type AccountSummary = {
  name: string;
  firstName: string;
  email: string;
  company?: string;
  type: "retail" | "trade";
  status: "active" | "pending" | "rejected" | "suspended";
  emailVerified: boolean;
  priceList: "retail" | "trade-standard" | "trade-gold";
  // Off every retail tier price: only for approved trade accounts
  discount: number;
  terms: "card" | "30-days";
};

export type SessionState = {
  csrfToken: string;
  account: AccountSummary | null;
  basket: Basket;
  saved: string[];
  compare: ProductSummary[];
  preferences: { vat: VatMode; region: DeliveryRegion };
};

export const COMPARE_LIMIT = 4;
export const MAX_QUANTITY = 100_000;

// ------------------------------------------------------- request bodies

const quantity = z.number().int().min(1).max(MAX_QUANTITY);

export const basketAddSchema = z
  .object({ slug: slugSchema, quantity, selection: selectionSchema.default({}) })
  .strict();

export const basketUpdateSchema = z
  .object({ lineId: z.uuid(), quantity: z.number().int().min(0).max(MAX_QUANTITY) })
  .strict();

export const basketRemoveSchema = z.object({ lineId: z.uuid() }).strict();

export const savedSchema = z.object({ slug: slugSchema }).strict();

export const compareSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), slug: slugSchema }).strict(),
  z.object({ action: z.literal("remove"), slug: slugSchema }).strict(),
  z.object({ action: z.literal("clear") }).strict(),
]);

export const preferencesSchema = z
  .object({ vat: z.enum(["ex", "inc"]), region: z.enum(["uk", "eu", "world"]) })
  .partial()
  .strict();

const name = z.string().trim().min(2, "Enter your name").max(80);
const email = z.email("Enter a valid email address").max(254);

export const quoteSchema = z
  .object({
    slug: slugSchema,
    quantity,
    selection: selectionSchema.default({}),
    name,
    email,
    company: z.string().trim().max(120).optional(),
    message: z.string().trim().max(1000).optional(),
    // Honeypot: hidden from people, so it must stay empty
    website: z.string().max(0).optional(),
  })
  .strict();

export type QuoteInput = z.input<typeof quoteSchema>;

export const reviewSchema = z
  .object({
    rating: z.number().int().min(1, "Choose a rating").max(5),
    title: z.string().trim().min(3, "Add a short title").max(80),
    body: z.string().trim().min(20, "Tell other buyers a little more (20 characters or more)").max(2000),
    name,
    email,
    website: z.string().max(0).optional(),
  })
  .strict();

export type ReviewInput = z.input<typeof reviewSchema>;
