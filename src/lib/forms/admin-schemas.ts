import { z } from "zod";

// Request bodies for the admin dashboard's API routes. Each route takes one
// body with an "action" field, so one route covers every change to a record.

const text = (max: number) => z.string().trim().max(max);
const required = (label: string, max = 200) => z.string().trim().min(1, `Enter ${label}`).max(max);
const money = z.number().min(0, "Use 0 or more").max(1_000_000);
const whole = z.number().int().min(0, "Use 0 or more").max(10_000_000);
const email = z.email("Enter a valid email address").max(254).transform((v) => v.toLowerCase());
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const priceList = z.enum(["retail", "trade-standard", "trade-gold"]);
const role = z.enum(["super_admin", "product_manager", "order_manager", "marketing_manager", "ai_manager"]);
// Links in the announcement bar stay on this site, or go to https pages
const href = z
  .string()
  .trim()
  .max(300)
  .refine((v) => (v.startsWith("/") && !v.startsWith("//")) || v.startsWith("https://"), "Use a link on this site (starting with /) or an https:// address");

export const adminLoginSchema = z
  .object({ email, password: z.string().min(1, "Enter your password").max(128) })
  .strict();

export const acceptInviteSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: z
      .string()
      .min(12, "Use 12 characters or more")
      .max(128)
      .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Use letters and at least one number"),
  })
  .strict();

// ------------------------------------------------------------------ orders

export const orderActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), status: z.enum(["paid", "processing", "delivered"]) }),
  z.object({
    action: z.literal("ship"),
    carrier: required("the carrier", 40),
    number: required("the tracking number", 60),
  }),
  z.object({
    action: z.literal("refund"),
    amount: z.number().positive("Enter the amount to refund").max(1_000_000),
    reason: required("a reason", 200),
  }),
  z.object({ action: z.literal("cancel"), reason: required("a reason", 200), restock: z.boolean() }),
  z.object({ action: z.literal("mark_paid") }),
  z.object({ action: z.literal("note"), text: required("a note", 1000) }),
]);
export type OrderAction = z.input<typeof orderActionSchema>;

// ------------------------------------------------------------------ quotes

const quoteLine = z.object({
  id: z.string().max(60),
  name: required("the product", 160),
  detail: text(160).optional(),
  slug: text(160).optional(),
  sku: text(60).optional(),
  quantity: z.number().int().min(1, "1 or more").max(10_000_000),
  unit: text(20).optional(),
  listPrice: money,
  unitPrice: money,
});

const quoteFields = {
  lines: z.array(quoteLine).max(40),
  delivery: money,
  validUntil: isoDate.or(z.literal("")),
  dispatch: text(80),
  paymentTerms: text(80),
  reply: text(2000),
  owner: text(40),
};

export const quoteActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), ...quoteFields }),
  z.object({ action: z.literal("send"), ...quoteFields }),
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("decline") }),
  z.object({ action: z.literal("reopen") }),
  z.object({ action: z.literal("convert") }),
]);
export type QuoteAction = z.input<typeof quoteActionSchema>;

export const newQuoteSchema = z
  .object({
    customerId: text(40).optional(),
    name: required("the contact name", 80),
    email,
    company: text(120).optional(),
  })
  .strict();

// --------------------------------------------------------------- customers

const terms = z.enum(["card", "30-days"]);

export const customerActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), priceList, terms, creditLimit: money }),
  z.object({ action: z.literal("reject") }),
  z.object({ action: z.literal("suspend") }),
  z.object({ action: z.literal("reactivate") }),
  z.object({ action: z.literal("update"), priceList, terms, creditLimit: money }),
]);
export type CustomerAction = z.input<typeof customerActionSchema>;

export const newCustomerSchema = z
  .object({
    name: required("the contact name", 80),
    email,
    company: text(120).optional(),
    type: z.enum(["retail", "trade"]),
    priceList,
    terms,
    creditLimit: money,
  })
  .strict();

// ---------------------------------------------------------------- products

const tier = z.object({ min: whole, max: whole.nullable(), price: money });
const tiers = z
  .array(tier)
  .min(1)
  .max(10)
  .refine((list) => list.every((t, i) => i === 0 || t.min > list[i - 1].min), "Each tier starts above the one before");

export const productSchema = z
  .object({
    name: required("a name", 160),
    description: text(4000),
    status: z.enum(["live", "draft"]),
    retail: z.boolean(),
    trade: z.boolean(),
    quotes: z.boolean(),
    stock: whole,
    lowStock: whole,
    minOrder: z.number().int().min(1, "1 or more").max(1_000_000),
    tags: text(300),
    seoTitle: text(70),
    seoDescription: text(170),
    hiddenColours: z.array(text(20)).max(400),
    tiers,
  })
  .strict();
export type ProductInput = z.input<typeof productSchema>;

// --------------------------------------------- categories, new products

// A picture on the site: one of its own images or an upload from the admin
const imagePath = z
  .string()
  .trim()
  .max(200)
  .regex(/^\/(images|uploads)\/[a-zA-Z0-9/_.-]+\.(webp|jpe?g|png|avif)$/, "Upload a picture");

export const catalogActionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("category_save"),
      slug: text(80).optional(), // missing: a new category
      name: required("a name", 60),
      description: required("a short description", 300),
      banner: imagePath,
      hidden: z.boolean(),
    })
    .strict(),
  z.object({ action: z.literal("category_delete"), slug: text(80) }).strict(),
  z
    .object({
      action: z.literal("collection_save"),
      slug: text(80).optional(), // missing: a new sub-category
      categorySlug: text(80),
      name: required("a name", 80),
      description: required("a one-line description", 160),
      image: imagePath,
      banner: imagePath.nullable(),
      hidden: z.boolean(),
    })
    .strict(),
  z.object({ action: z.literal("collection_delete"), slug: text(80) }).strict(),
  z
    .object({
      action: z.literal("product_images"),
      slug: text(120),
      images: z.array(imagePath).min(1, "Add at least one photo").max(8, "Up to 8 photos"),
    })
    .strict(),
]);
export type CatalogAction = z.input<typeof catalogActionSchema>;

const choice = z
  .object({
    value: required("a code", 24).regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, dots and dashes only"),
    label: required("a name", 60),
    hex: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour")
      .optional(),
    note: text(60).optional(),
    extra: z.number().min(0, "Use 0 or more").max(10_000).optional(),
  })
  .strict();

const choiceGroup = z
  .object({
    key: z.enum(["colour", "size", "style", "putUp"]),
    label: required("a label", 40),
    display: z.enum(["swatches", "cards", "select"]),
    required: z.boolean(),
    choices: z.array(choice).max(60),
  })
  .strict();

export const newProductSchema = z
  .object({
    name: required("a name", 160),
    sku: required("a SKU", 40).regex(/^[A-Za-z0-9-]+$/, "Letters, numbers and dashes only"),
    brand: required("a brand", 60),
    collectionSlug: text(80).min(1, "Pick a sub-category"),
    unit: z.enum(["metre", "each", "pack", "cone", "card", "roll"]),
    description: text(4000),
    images: z.array(imagePath).min(1, "Add at least one photo").max(8, "Up to 8 photos"),
    tiers,
    madeToOrder: z.boolean(),
    leadTimeWeeks: z.tuple([z.number().int().min(0).max(52), z.number().int().min(0).max(52)]),
    minOrder: z.number().int().min(1, "1 or more").max(1_000_000),
    colourLabel: text(60),
    specifications: z.array(z.object({ label: required("a label", 40), value: required("a value", 120) }).strict()).max(12),
    // Zips: the tape colours (the rest of the zip configurator is standard)
    zipColours: z.array(z.object({ code: required("a code", 12), name: required("a name", 40), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict()).max(60),
    // Every other range: the choices on its product page
    choices: z.object({ title: required("a step title", 40), groups: z.array(choiceGroup).max(4) }).strict().nullable(),
    status: z.enum(["live", "draft"]),
    retail: z.boolean(),
    trade: z.boolean(),
    quotes: z.boolean(),
    stock: whole,
    lowStock: whole,
    tags: text(300),
  })
  .strict();
export type NewProductInput = z.input<typeof newProductSchema>;

// ----------------------------------------------------------------- pricing

export const pricingActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("minimums"), minOrderValue: money, retailMinOrderValue: money, defaultMoq: z.number().int().min(1).max(1_000_000) }),
  z.object({
    action: z.literal("list"),
    id: priceList,
    note: text(80),
    appliesTo: text(80),
    discount: z.number().min(0, "0% or more").max(0.9, "90% at most"),
  }),
  z.object({ action: z.literal("tiers"), slug: required("a product", 160), tiers }),
  z.object({
    action: z.literal("agreed_save"),
    id: text(40).optional(),
    customerId: required("a customer", 40),
    slug: required("a product", 160),
    price: money,
    validUntil: isoDate.or(z.literal("")),
  }),
  z.object({ action: z.literal("agreed_remove"), id: required("a price", 40) }),
]);
export type PricingAction = z.input<typeof pricingActionSchema>;

// ----------------------------------------------------------------- content

export const contentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("announcement_save"),
    id: text(40).optional(),
    text: required("the message", 120),
    linkLabel: required("the link text", 40),
    linkHref: href,
    active: z.boolean(),
  }),
  z.object({ action: z.literal("announcement_delete"), id: required("an announcement", 40) }),
  z.object({
    action: z.literal("hero_save"),
    lines: z.tuple([required("line 1", 40), required("line 2", 40), required("line 3", 40)]),
    intro: required("the introduction", 400),
  }),
  z.object({
    action: z.literal("faq_save"),
    id: text(40).optional(),
    question: required("the question", 200),
    answer: required("the answer", 2000),
    category: required("a category", 40),
    published: z.boolean(),
  }),
  z.object({ action: z.literal("faq_delete"), id: required("a question", 40) }),
  z.object({
    action: z.literal("post_save"),
    id: text(40).optional(),
    title: required("a title", 160),
    slug: z
      .string()
      .trim()
      .min(3, "Enter the address")
      .max(120)
      .regex(/^(guides|blog)\/[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use guides/your-title or blog/your-title, lower case with hyphens"),
    type: z.enum(["Buying guide", "Blog post"]),
    status: z.enum(["live", "draft", "scheduled"]),
    excerpt: required("a summary", 300),
    body: text(20000),
  }),
  z.object({ action: z.literal("post_delete"), id: required("a post", 40) }),
  z.object({
    action: z.literal("coupon_save"),
    isNew: z.boolean(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,20}$/, "Use 3 to 20 letters and numbers"),
    kind: z.enum(["percent", "fixed", "free_shipping"]),
    value: money,
    minSpend: money,
    audience: z.enum(["everyone", "retail", "trade", "new"]),
    description: required("a description", 80),
    endsAt: isoDate.or(z.literal("")),
    active: z.boolean(),
  }),
  z.object({ action: z.literal("coupon_delete"), code: required("a code", 20) }),
]);
export type ContentAction = z.input<typeof contentActionSchema>;

// -------------------------------------------------- shipping, payments, VAT

const rate = z.object({
  id: z.string().trim().max(40),
  label: required("the method name", 60),
  eta: required("the delivery time", 60),
  price: money,
});

export const shippingSchema = z
  .object({
    zones: z
      .array(
        z.object({
          id: z.enum(["uk", "eu", "world"]),
          name: required("the zone name", 60),
          countries: required("what the zone covers", 160),
          freeOver: money.nullable(),
          active: z.boolean(),
          rates: z.array(rate).min(1, "Keep at least one delivery method").max(8),
        }),
      )
      .length(3),
    dispatchCutOff: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:00"),
  })
  .strict();
export type ShippingInput = z.input<typeof shippingSchema>;

export const paymentsSchema = z
  .object({
    payments: z.object({ card: z.boolean(), wallets: z.boolean(), paypal: z.boolean(), bankTransfer: z.boolean(), account: z.boolean() }),
    vatRate: z.number().min(0).max(0.5),
    pricesShown: z.enum(["ex", "inc"]),
    vatNumber: z
      .string()
      .trim()
      .max(20)
      .regex(/^(|GB\s?\d{9}(\d{3})?)$/i, "Use a UK VAT number, like GB123456789"),
    invoicePrefix: z.string().trim().min(1, "Enter a prefix").max(12).regex(/^[A-Z0-9-]+$/i, "Letters, numbers and hyphens only"),
    invoiceFooter: text(400),
    attachInvoice: z.boolean(),
    defaultCreditLimit: money,
    holdWhenOverdue: z.boolean(),
    paymentReminders: z.boolean(),
  })
  .strict();
export type PaymentsInput = z.input<typeof paymentsSchema>;

export const settingsSchema = z
  .object({
    storeName: required("the store name", 80),
    legalName: required("the legal name", 120),
    storeEmail: email,
    ordersEmail: email,
    announcementBar: z.boolean(),
    showStock: z.boolean(),
    maintenance: z.boolean(),
    notifications: z.record(z.string().max(40), z.boolean()),
    cookieBanner: z.boolean(),
    keepRecordsYears: z.number().int().min(6, "HMRC needs 6 years").max(12),
    closeInactiveYears: z.number().int().min(1).max(10),
  })
  .strict();
export type SettingsInput = z.input<typeof settingsSchema>;

// ------------------------------------------------------------------- staff

export const staffActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("invite"), name: required("their name", 80), email, role }),
  z.object({ action: z.literal("role"), id: required("a staff member", 40), role }),
  z.object({ action: z.literal("resend"), id: required("a staff member", 40) }),
  z.object({ action: z.literal("remove"), id: required("a staff member", 40) }),
]);
export type StaffAction = z.input<typeof staffActionSchema>;

// ------------------------------------------------------------- 3D and AI

export const modelActionSchema = z
  .object({ id: required("a model", 40), action: z.enum(["publish", "offline", "approve"]) })
  .strict();

export const aiActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("assistant"), id: required("an assistant", 40), live: z.boolean() }),
  z.object({
    action: z.literal("behaviour"),
    tone: required("a tone", 80),
    handoverOnRequest: z.boolean(),
    handoverOnProblems: z.boolean(),
    handoverWhenUnsure: z.boolean(),
    showTradePrices: z.boolean(),
    handoverEmail: email,
  }),
  z.object({ action: z.literal("review"), id: required("a conversation", 40) }),
]);
export type AiAction = z.input<typeof aiActionSchema>;
