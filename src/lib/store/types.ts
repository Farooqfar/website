import type { Image, PriceTier, PriceUnit, ProductChoices, ProductOptions } from "@/lib/catalog/types";
import type { Selection } from "@/lib/session/types";

// Shapes of the shop's working data: orders, customers, quotes, enquiries,
// content and settings. The admin dashboard edits them and the storefront
// reads them. Until the NestJS API and PostgreSQL arrive (weeks 3–9) they
// live in one JSON file on the server (lib/server/store.ts).
// Keep this file free of server-only imports: the browser uses the types.

export type Zone = "uk" | "eu" | "world";
export type CustomerType = "retail" | "trade";

export type Address = {
  name: string;
  company?: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postcode: string;
  country: string; // ISO 3166-1 alpha-2, e.g. GB
  phone?: string;
};

// ------------------------------------------------------------------ orders

export const ORDER_STATUSES = [
  "awaiting_payment",
  "paid",
  "processing",
  "on_account",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orderStatusLabels: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  on_account: "On account",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_METHODS = ["card", "paypal", "apple_pay", "google_pay", "bank_transfer", "account"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const paymentLabels: Record<PaymentMethod, string> = {
  card: "Card",
  paypal: "PayPal",
  apple_pay: "Apple Pay",
  google_pay: "Google Pay",
  bank_transfer: "Bank transfer",
  account: "Account, 30 days",
};

export type OrderLine = {
  slug: string;
  name: string;
  sku: string;
  image: Image;
  unit: PriceUnit;
  quantity: number;
  unitPrice: number; // ex VAT
  lineTotal: number; // ex VAT
  details: string[];
  // The configurator choices, kept so "Reorder" can add the same line again
  selection?: Selection;
};

export type Order = {
  id: string; // AN-10483
  createdAt: string; // ISO
  customer: { name: string; email: string; company?: string; userId?: string; type: CustomerType };
  lines: OrderLine[];
  subtotal: number; // ex VAT
  discount: number; // ex VAT
  shipping: number; // ex VAT
  vat: number;
  total: number; // inc VAT
  coupon?: string;
  zone: Zone;
  shippingMethod: string;
  payment: { method: PaymentMethod; status: "pending" | "paid" | "refunded" | "on_account"; reference?: string };
  status: OrderStatus;
  shippingAddress: Address;
  billingAddress: Address;
  poNumber?: string;
  notes?: string;
  tracking?: { carrier: string; number: string };
  timeline: { at: string; label: string; note?: string }[];
  // Notes the team leaves on the order. Customers never see them.
  internalNotes?: { at: string; by: string; text: string }[];
  refunded?: number; // inc VAT, when part or all of the order was refunded
};

// ------------------------------------------------------------- customers

export type PriceList = "retail" | "trade-standard" | "trade-gold";
export const priceListLabels: Record<PriceList, string> = {
  retail: "Retail",
  "trade-standard": "Trade standard",
  "trade-gold": "Trade gold",
};
// Discount off the retail tier price for each list
export const priceListDiscount: Record<PriceList, number> = {
  retail: 0,
  "trade-standard": 0.15,
  "trade-gold": 0.22,
};

export type CustomerStatus = "active" | "pending" | "rejected" | "suspended";

export type Customer = {
  id: string;
  email: string;
  name: string;
  company?: string;
  vatNumber?: string;
  phone?: string;
  businessType?: string;
  type: CustomerType;
  status: CustomerStatus;
  priceList: PriceList;
  terms: "card" | "30-days";
  creditLimit: number;
  createdAt: string;
  emailVerified: boolean;
  addresses: Address[];
  marketing: boolean;
};

// What the browser may see about the signed-in customer
export type PublicCustomer = Omit<Customer, "addresses"> & { addresses: Address[] };

export type StaffRole = "super_admin" | "product_manager" | "order_manager" | "marketing_manager" | "ai_manager";
export const staffRoleLabels: Record<StaffRole, string> = {
  super_admin: "Super admin",
  product_manager: "Product manager",
  order_manager: "Order manager",
  marketing_manager: "Marketing manager",
  ai_manager: "AI manager",
};

export type Staff = {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  lastActiveAt?: string;
  status?: "active" | "invited";
  twoStep?: boolean;
};

// Admin areas, for the role table on Staff and roles
export const ADMIN_AREAS = [
  "orders",
  "quotes",
  "products",
  "pricing",
  "customers",
  "content",
  "ai",
  "reports",
  "settings",
  "staff",
] as const;
export type AdminArea = (typeof ADMIN_AREAS)[number];

// ---------------------------------------------------------- quotes, forms

export const QUOTE_STATUSES = ["new", "in_review", "sent", "accepted", "declined"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export const quoteStatusLabels: Record<QuoteStatus, string> = {
  new: "New request",
  in_review: "In review",
  sent: "Sent to customer",
  accepted: "Accepted",
  declined: "Declined",
};

// A priced line on a quotation, set by staff
export type QuoteLine = {
  id: string;
  name: string;
  detail?: string;
  slug?: string;
  sku?: string;
  quantity: number;
  unit?: string;
  listPrice: number; // ex VAT, per unit
  unitPrice: number; // ex VAT, per unit, as quoted
};

export type Quote = {
  id: string; // Q-2052
  createdAt: string;
  status: QuoteStatus;
  source: "product" | "contact" | "made-to-order" | "logo-development" | "trade" | "quick-order" | "admin";
  customer: { name: string; email: string; company?: string; userId?: string };
  items: { name: string; slug?: string; quantity: number; unit?: string; notes?: string }[];
  message?: string;
  value?: number; // quoted total ex VAT, set by staff
  // Set in the admin while the quote is priced
  owner?: string; // staff id
  lines?: QuoteLine[];
  delivery?: number; // ex VAT
  validUntil?: string; // ISO date
  dispatch?: string;
  paymentTerms?: string;
  reply?: string; // message shown on the quotation
  sentAt?: string;
  orderId?: string; // once converted
  history?: { at: string; label: string }[];
};

export const ENQUIRY_TOPICS = ["general", "quote", "trade", "made-to-order", "logo-development", "samples", "order"] as const;
export type EnquiryTopic = (typeof ENQUIRY_TOPICS)[number];
export const enquiryTopicLabels: Record<EnquiryTopic, string> = {
  general: "General question",
  quote: "Request a quote",
  trade: "Trade enquiry",
  "made-to-order": "Made to order",
  "logo-development": "Logo development",
  samples: "Samples and colour cards",
  order: "An existing order",
};

export type Enquiry = {
  id: string;
  createdAt: string;
  topic: EnquiryTopic;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  product?: string;
  message: string;
  details?: Record<string, string>;
  status: "new" | "replied" | "closed";
};

// ----------------------------------------------------- catalogue editing

// Changes the admin makes to a catalogue product. Anything not set keeps
// the catalogue's own value.
export type ProductEdit = {
  name?: string;
  description?: string[];
  status?: "live" | "draft";
  tiers?: PriceTier[];
  stock?: number;
  lowStock?: number;
  minOrder?: number;
  retail?: boolean;
  trade?: boolean;
  quotes?: boolean;
  tags?: string;
  seoTitle?: string;
  seoDescription?: string;
  hiddenColours?: string[]; // colour codes taken off the store
  updatedAt?: string;
  updatedBy?: string;
};

// Categories, sub-categories (collections) and products added or changed
// in the admin. Entries for the catalogue's own categories and collections
// replace its wording and pictures; entries marked custom are new ones.
// Products made in the admin live here in full; edits to them (name,
// prices, status) go in productEdits like every other product.
export type CategoryEntry = {
  slug: string;
  name: string;
  description: string;
  banner: string; // image path, shown at the top of the category page
  hidden: boolean;
  custom: boolean;
  updatedAt: string;
  updatedBy: string;
};

export type CollectionEntry = {
  slug: string;
  categorySlug: string;
  name: string;
  description: string;
  image: string; // card on the category page
  banner: string | null; // top of its product list; null uses the category's
  hidden: boolean;
  custom: boolean;
  updatedAt: string;
  updatedBy: string;
};

export type CustomProduct = {
  slug: string;
  sku: string;
  name: string;
  brand: string;
  collectionSlug: string;
  unit: PriceUnit;
  images: Image[];
  tiers: PriceTier[];
  madeToOrder: boolean;
  minOrder: number;
  leadTimeWeeks: [number, number];
  colourLabel: string;
  description: string[];
  specifications: { label: string; value: string }[];
  options: ProductOptions | null;
  choices: ProductChoices | null;
  createdAt: string;
  createdBy: string;
};

export type CatalogData = {
  categories: Record<string, CategoryEntry>;
  collections: Record<string, CollectionEntry>;
  products: CustomProduct[];
};

// Price lists. The three lists are fixed (customers point at their id);
// staff set the discount off retail and the wording.
export type PriceListInfo = { id: PriceList; name: string; note: string; appliesTo: string; discount: number };

// A price agreed with one customer for one product, ex VAT per unit
export type CustomerPrice = { id: string; customerId: string; slug: string; price: number; validUntil: string | null };

// 3D models for the product viewer (the viewer itself arrives with the
// 3D work in the proposal; this is the library staff manage)
export type ModelStatus = "live" | "review" | "too_large" | "to_upload";
export type ProductModel = {
  id: string;
  slug: string; // product
  file: string | null;
  sizeMb: number | null;
  polygons: number | null;
  textures: string | null;
  status: ModelStatus;
  opens: number; // viewer opens, 30 days
  updatedAt: string;
};

// AI assistants (connected in the AI phase of the proposal). Staff switch
// each one on or off and set how they behave.
export type AiAssistant = {
  id: string;
  name: string;
  description: string;
  live: boolean;
  headline: { value: number; label: string };
  stats: { label: string; value: string }[];
};
export type AiConversation = { id: string; question: string; who: string; at: string; assistant: string; reason: string; reviewed: boolean };
export type AiSettings = {
  assistants: AiAssistant[];
  tone: string;
  handoverOnRequest: boolean;
  handoverOnProblems: boolean;
  handoverWhenUnsure: boolean;
  showTradePrices: boolean;
  handoverEmail: string;
  budget: number;
  spent: number;
  messages: number;
  conversations: AiConversation[];
};

// ------------------------------------------------------- content, settings

export type Announcement = { id: string; text: string; link: { label: string; href: string }; active: boolean };

export type Faq = { id: string; question: string; answer: string; category: string; views: number; published: boolean };

export type Post = {
  id: string;
  title: string;
  slug: string;
  type: "Buying guide" | "Blog post";
  author: string;
  status: "live" | "draft" | "scheduled";
  updatedAt: string;
  excerpt: string;
  body: string;
};

export type Coupon = {
  code: string;
  kind: "percent" | "fixed" | "free_shipping";
  value: number;
  minSpend: number; // ex VAT
  audience: "everyone" | "retail" | "trade" | "new";
  description: string;
  endsAt: string | null;
  used: number;
  active: boolean;
};

export type ShippingRate = { id: string; label: string; price: number; eta: string };
export type ShippingZone = {
  id: Zone;
  name: string;
  countries: string;
  rates: ShippingRate[];
  freeOver: number | null; // ex VAT, standard rate only
  active: boolean;
};

export type StoreSettings = {
  vatRate: number;
  pricesShown: "ex" | "inc";
  minOrderValue: number; // ex VAT, trade orders
  retailMinOrderValue: number;
  defaultMoq: number;
  lowStockDefault: number;
  payments: { card: boolean; wallets: boolean; paypal: boolean; bankTransfer: boolean; account: boolean };
  storeEmail: string;
  dispatchCutOff: string; // "14:00"
  // Store details (invoices, emails, footer)
  storeName: string;
  legalName: string;
  ordersEmail: string;
  vatNumber: string;
  // Invoices
  invoicePrefix: string;
  invoiceFooter: string;
  attachInvoice: boolean;
  // Pay on account defaults for newly approved trade accounts
  defaultCreditLimit: number;
  holdWhenOverdue: boolean;
  paymentReminders: boolean;
  // Website switches
  announcementBar: boolean;
  showStock: boolean;
  maintenance: boolean;
  // Emails the store sends, by key (see config/admin.ts)
  notifications: Record<string, boolean>;
  // Privacy
  cookieBanner: boolean;
  keepRecordsYears: number;
  closeInactiveYears: number;
};

export type ActivityEntry = { at: string; who: string; what: string };

export type HomeHeroContent = { lines: [string, string, string]; intro: string };

export type SiteContent = {
  announcements: Announcement[];
  hero: HomeHeroContent;
  faqs: Faq[];
  posts: Post[];
};
