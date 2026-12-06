import "server-only";
import { products } from "@/lib/catalog/data";
import { roundMoney, unitPriceFor } from "@/lib/catalog/pricing";
import { hashPasswordSync } from "@/lib/server/password";
import type { StoreData } from "@/lib/server/store";
import type {
  Address,
  AiSettings,
  Coupon,
  Customer,
  CustomerPrice,
  Faq,
  Order,
  OrderLine,
  OrderStatus,
  PaymentMethod,
  Post,
  PriceListInfo,
  ProductModel,
  Quote,
  QuoteLine,
  ShippingZone,
} from "@/lib/store/types";

/*
  SAMPLE DATA written to .data/store.json the first time the server starts.
  The customer and order names follow the approved admin design. Every
  person, company and email address here is made up (emails use .example).

  DEMO SIGN-INS (development only, never seeded in production):
    Trade (B2B portal):  buying@northgate.example
    Retail account:      priya.shah@mail.example
    Admin dashboard:     hannah.clarke@an-trimmings.example
  All three use the password in DEMO_PASSWORD below.
  Delete .data/store.json to start again from this file.
*/
export const DEMO_PASSWORD = "Trimmings-Demo-2026";

const day = 24 * 60 * 60 * 1000;
const NOW = Date.now();
const ago = (days: number, hour = 10, minute = 0) => {
  const d = new Date(NOW - days * day);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const address = (name: string, company: string | undefined, line1: string, city: string, postcode: string, country = "GB"): Address => ({
  name,
  company,
  line1,
  city,
  postcode,
  country,
});

type Seed = { id: string; email: string; name: string; company?: string; type: Customer["type"]; status: Customer["status"]; priceList: Customer["priceList"]; terms: Customer["terms"]; joinedDaysAgo: number; city: string; postcode: string; credit?: number; businessType?: string; vat?: string };

const customerSeeds: Seed[] = [
  { id: "c-marlow", email: "orders@marlowbridal.example", name: "Sarah Marlow", company: "Marlow Bridal Studio", type: "trade", status: "active", priceList: "trade-standard", terms: "card", joinedDaysAgo: 640, city: "Marlow", postcode: "SL7 1AA", businessType: "Bridal and occasionwear" },
  { id: "c-northgate", email: "buying@northgate.example", name: "James Holt", company: "Northgate Uniforms Ltd", type: "trade", status: "active", priceList: "trade-gold", terms: "30-days", joinedDaysAgo: 2010, city: "Leeds", postcode: "LS1 4AP", credit: 25000, businessType: "Workwear and uniforms", vat: "GB000000000" },
  { id: "c-priya", email: "priya.shah@mail.example", name: "Priya Shah", type: "retail", status: "active", priceList: "retail", terms: "card", joinedDaysAgo: 320, city: "Leicester", postcode: "LE1 5WW" },
  { id: "c-brightwell", email: "accounts@brightwell.example", name: "Grace Bright", company: "Brightwell Bridal", type: "trade", status: "pending", priceList: "retail", terms: "card", joinedDaysAgo: 4, city: "Leicester", postcode: "LE2 7AB", businessType: "Bridal and occasionwear" },
  { id: "c-theatre", email: "wardrobe@theatreroyal.example", name: "Ana Ferreira", company: "Theatre Royal Wardrobe", type: "trade", status: "active", priceList: "trade-standard", terms: "30-days", joinedDaysAgo: 1030, city: "Bath", postcode: "BA1 1ET", credit: 8000, businessType: "Theatre and costume" },
  { id: "c-elliot", email: "e.barnes@mail.example", name: "Elliot Barnes", type: "retail", status: "active", priceList: "retail", terms: "card", joinedDaysAgo: 120, city: "Bristol", postcode: "BS1 4DJ" },
  { id: "c-kestrel", email: "buying@kestrel.example", name: "Tom Kestrel", company: "Kestrel Workwear", type: "trade", status: "pending", priceList: "retail", terms: "card", joinedDaysAgo: 3, city: "Bradford", postcode: "BD1 1HY", businessType: "Workwear and PPE" },
  { id: "c-cotswold", email: "hello@cotswold.example", name: "Ruth Ellis", company: "Cotswold Upholstery Co", type: "trade", status: "active", priceList: "trade-standard", terms: "card", joinedDaysAgo: 790, city: "Cirencester", postcode: "GL7 1AA", businessType: "Furniture and upholstery" },
  { id: "c-lucy", email: "lucy.f@mail.example", name: "Lucy Fairweather", type: "retail", status: "active", priceList: "retail", terms: "card", joinedDaysAgo: 245, city: "York", postcode: "YO1 7HH" },
  { id: "c-dunmore", email: "finance@dunmore.example", name: "Iain Dunmore", company: "Dunmore Textiles", type: "trade", status: "suspended", priceList: "trade-standard", terms: "30-days", joinedDaysAgo: 950, city: "Glasgow", postcode: "G1 1XQ", credit: 5000, businessType: "Textile manufacturing" },
  { id: "c-rowe", email: "studio@atelierrowe.example", name: "Ella Rowe", company: "Atelier Rowe", type: "trade", status: "pending", priceList: "retail", terms: "card", joinedDaysAgo: 2, city: "London", postcode: "E2 8DY", businessType: "Fashion house" },
  { id: "c-harbour", email: "office@harboursail.example", name: "Ben Penrose", company: "Harbour Sailmakers", type: "trade", status: "pending", priceList: "retail", terms: "card", joinedDaysAgo: 0, city: "Plymouth", postcode: "PL1 2PB", businessType: "Marine covers" },
  { id: "c-moorland", email: "saddles@moorland.example", name: "Kate Moor", company: "Moorland Saddlery", type: "trade", status: "pending", priceList: "retail", terms: "card", joinedDaysAgo: 0, city: "Harrogate", postcode: "HG1 1BL", businessType: "Leather and saddlery" },
  { id: "c-hana", email: "hana.o@mail.example", name: "Hana Okafor", type: "retail", status: "active", priceList: "retail", terms: "card", joinedDaysAgo: 60, city: "Manchester", postcode: "M1 1AE" },
  { id: "c-omar", email: "omar.h@mail.example", name: "Omar Haddad", type: "retail", status: "active", priceList: "retail", terms: "card", joinedDaysAgo: 30, city: "Birmingham", postcode: "B1 1BB" },
];

const demoAccounts = new Set(["c-northgate", "c-priya"]);

// Seeded zip lines use the first choice of each required option, matching
// the colour shown in their name, so they can be reordered as they were
function seedSelection(p: (typeof products)[number]): Pick<OrderLine, "selection" | "details"> {
  const o = p.options;
  if (!o) return { details: p.colourLabel ? [`Colour: ${p.colourLabel}`] : [] };
  const code = p.colourLabel.split(" ")[0];
  const colour = o.colours.find((c) => c.code === code) ?? o.colours[0];
  const [width, qty, slider] = [o.rollWidths[0], o.rollQuantities[0], o.sliders[0]];
  return {
    selection: { colour: colour.code, rollWidth: width.value, rollQuantity: qty.value, slider: slider.value },
    details: [`Tape colour: ${colour.code} ${colour.name}`, `Roll width of teeth: ${width.label}`, `Roll quantity: ${qty.label}`, `Roll sliders: ${slider.label}`],
  };
}

function lineFrom(index: number, quantity: number): OrderLine {
  const p = products[index % products.length];
  const unitPrice = unitPriceFor(p.tiers, quantity);
  return {
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    image: p.image,
    unit: p.unit,
    quantity,
    unitPrice,
    lineTotal: roundMoney(unitPrice * quantity),
    ...seedSelection(p),
  };
}

type OrderSeed = { n: number; customer: string; daysAgo: number; hour: number; minute: number; lines: [number, number][]; method: PaymentMethod; status: OrderStatus };
const orderSeeds: OrderSeed[] = [
  { n: 10482, customer: "c-marlow", daysAgo: 0, hour: 10, minute: 42, lines: [[0, 200], [3, 120], [12, 50], [44, 10], [45, 10], [47, 5]], method: "card", status: "processing" },
  { n: 10481, customer: "c-priya", daysAgo: 0, hour: 9, minute: 15, lines: [[48, 5], [50, 2]], method: "paypal", status: "paid" },
  { n: 10480, customer: "c-northgate", daysAgo: 1, hour: 16, minute: 3, lines: [[1, 500], [5, 400], [9, 300], [46, 20], [49, 120]], method: "account", status: "on_account" },
  { n: 10479, customer: "c-elliot", daysAgo: 1, hour: 11, minute: 48, lines: [[50, 1], [48, 3], [45, 1]], method: "card", status: "shipped" },
  { n: 10478, customer: "c-cotswold", daysAgo: 2, hour: 14, minute: 20, lines: [[2, 300], [8, 200], [47, 30]], method: "card", status: "shipped" },
  { n: 10477, customer: "c-hana", daysAgo: 2, hour: 8, minute: 57, lines: [[52, 1]], method: "card", status: "refunded" },
  { n: 10476, customer: "c-lucy", daysAgo: 3, hour: 19, minute: 31, lines: [[48, 10], [49, 2]], method: "apple_pay", status: "shipped" },
  { n: 10475, customer: "c-brightwell", daysAgo: 3, hour: 12, minute: 6, lines: [[4, 600], [7, 500], [48, 300]], method: "bank_transfer", status: "awaiting_payment" },
  { n: 10474, customer: "c-theatre", daysAgo: 4, hour: 15, minute: 44, lines: [[6, 120], [48, 100]], method: "account", status: "on_account" },
  { n: 10473, customer: "c-omar", daysAgo: 4, hour: 10, minute: 12, lines: [[49, 1], [50, 1]], method: "card", status: "cancelled" },
  { n: 10472, customer: "c-northgate", daysAgo: 9, hour: 9, minute: 30, lines: [[1, 800], [10, 400]], method: "account", status: "delivered" },
  { n: 10471, customer: "c-marlow", daysAgo: 14, hour: 13, minute: 5, lines: [[3, 150], [48, 40]], method: "card", status: "delivered" },
  { n: 10470, customer: "c-priya", daysAgo: 22, hour: 18, minute: 40, lines: [[48, 3]], method: "card", status: "delivered" },
  { n: 10469, customer: "c-northgate", daysAgo: 27, hour: 11, minute: 0, lines: [[5, 1000], [46, 50]], method: "account", status: "delivered" },
];

const SHIPPING_UK = 6.95;

function buildOrders(customers: Customer[]): Order[] {
  return orderSeeds.map((s) => {
    const c = customers.find((x) => x.id === s.customer)!;
    const lines = s.lines.map(([i, q]) => lineFrom(i, q));
    const subtotal = roundMoney(lines.reduce((sum, l) => sum + l.lineTotal, 0));
    const shipping = subtotal >= 150 ? 0 : SHIPPING_UK;
    const vat = roundMoney((subtotal + shipping) * 0.2);
    const addr = c.addresses[0];
    const createdAt = ago(s.daysAgo, s.hour, s.minute);
    const paid = !["awaiting_payment", "cancelled"].includes(s.status) && s.method !== "account";
    const timeline: Order["timeline"] = [{ at: createdAt, label: "Order placed" }];
    if (paid) timeline.push({ at: createdAt, label: "Payment received" });
    if (["shipped", "delivered"].includes(s.status)) timeline.push({ at: ago(Math.max(s.daysAgo - 1, 0), 15), label: "Dispatched", note: "DPD Next Day" });
    if (s.status === "delivered") timeline.push({ at: ago(Math.max(s.daysAgo - 2, 0), 11), label: "Delivered" });
    if (s.status === "refunded") timeline.push({ at: ago(s.daysAgo, 15), label: "Refunded", note: "Item not needed" });
    if (s.status === "cancelled") timeline.push({ at: ago(s.daysAgo, 12), label: "Cancelled", note: "Cancelled by customer" });
    return {
      id: `AN-${s.n}`,
      createdAt,
      customer: { name: c.company ?? c.name, email: c.email, company: c.company, userId: c.id, type: c.type },
      lines,
      subtotal,
      discount: 0,
      shipping,
      vat,
      total: roundMoney(subtotal + shipping + vat),
      zone: "uk",
      shippingMethod: shipping === 0 ? "UK standard, free over £150" : "UK standard",
      payment: {
        method: s.method,
        status: s.method === "account" ? "on_account" : s.status === "refunded" ? "refunded" : paid ? "paid" : "pending",
        reference: paid ? `pi_${s.n}` : undefined,
      },
      status: s.status,
      shippingAddress: addr,
      billingAddress: addr,
      poNumber: c.type === "trade" ? `PO-${(s.n * 7) % 9000 + 1000}` : undefined,
      tracking: ["shipped", "delivered"].includes(s.status) ? { carrier: "DPD", number: `15501${s.n}` } : undefined,
      timeline,
    };
  });
}

// A quote line priced from the catalogue: list price at that quantity, and
// the price staff offered
function quoteLine(index: number, quantity: number, discount: number, detail?: string): QuoteLine {
  const p = products[index % products.length];
  const listPrice = unitPriceFor(p.tiers, quantity);
  return {
    id: `ql-${index}-${quantity}`,
    name: p.name,
    detail: detail ?? p.colourLabel,
    slug: p.slug,
    sku: p.sku,
    quantity,
    unit: p.unit,
    listPrice,
    unitPrice: roundMoney(listPrice * (1 - discount)),
  };
}

// A year of older, delivered orders, so the admin's charts and reports have
// something to show. Deterministic: the same orders on every start.
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildHistory(customers: Customer[]): Order[] {
  const random = rng(1968);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const buyers = customers.filter((c) => c.status === "active" || c.status === "suspended");
  const trade = buyers.filter((c) => c.type === "trade");
  const retail = buyers.filter((c) => c.type === "retail");
  const orders: Order[] = [];
  for (let i = 0; i < 170; i++) {
    const daysAgo = 29 + Math.floor(i * 2.1) + Math.floor(random() * 2);
    const isTrade = random() < 0.62;
    const c = isTrade ? pick(trade) : pick(retail);
    const count = 1 + Math.floor(random() * (isTrade ? 4 : 2));
    const lines = Array.from({ length: count }, () => {
      const index = Math.floor(random() * products.length);
      const p = products[index];
      const quantity = isTrade ? Math.max(p.minOrder, 20 + Math.floor(random() * 30) * 10) : Math.max(p.minOrder, 1 + Math.floor(random() * 6));
      return lineFrom(index, quantity);
    });
    const subtotal = roundMoney(lines.reduce((sum, l) => sum + l.lineTotal, 0));
    const shipping = subtotal >= 150 ? 0 : SHIPPING_UK;
    const vat = roundMoney((subtotal + shipping) * 0.2);
    const method: PaymentMethod = isTrade && c.terms === "30-days" ? "account" : pick<PaymentMethod>(["card", "card", "paypal", "apple_pay"]);
    const createdAt = ago(daysAgo, 9 + Math.floor(random() * 8), Math.floor(random() * 60));
    const n = 10468 - i;
    orders.push({
      id: `AN-${n}`,
      createdAt,
      customer: { name: c.company ?? c.name, email: c.email, company: c.company, userId: c.id, type: c.type },
      lines,
      subtotal,
      discount: 0,
      shipping,
      vat,
      total: roundMoney(subtotal + shipping + vat),
      zone: "uk",
      shippingMethod: shipping === 0 ? "UK standard, free over £150" : "UK standard",
      payment: { method, status: "paid", reference: `pi_${n}` },
      status: "delivered",
      shippingAddress: c.addresses[0],
      billingAddress: c.addresses[0],
      poNumber: c.type === "trade" ? `PO-${(n * 7) % 9000 + 1000}` : undefined,
      tracking: { carrier: "DPD", number: `15501${n}` },
      timeline: [
        { at: createdAt, label: "Order placed" },
        { at: createdAt, label: method === "account" ? "Charged to account" : "Payment received" },
        { at: ago(daysAgo - 1, 15), label: "Dispatched", note: "DPD Next Day" },
        { at: ago(daysAgo - 2, 11), label: "Delivered" },
        ...(method === "account" ? [{ at: ago(Math.max(daysAgo - 30, 1), 10), label: "Invoice paid" }] : []),
      ],
    });
  }
  return orders;
}

const quotes: Quote[] = [
  { id: "Q-2051", createdAt: ago(3, 11), status: "new", source: "product", customer: { name: "Mia Clarke", email: "buying@stclare.example", company: "St Clare School Wear" }, items: [{ name: "Grosgrain ribbon 25 mm, navy", quantity: 1200, unit: "m" }], message: "School colours, navy and gold. Monthly call-offs if possible.", history: [{ at: ago(3, 11), label: "Request received from the website" }] },
  { id: "Q-2050", createdAt: ago(3, 15), status: "in_review", source: "made-to-order", customer: { name: "Leo Grant", email: "leo@grantleather.example", company: "Grant Leather Goods" }, items: [{ name: "YKK metal zips No.5, antique brass, 18 cm", quantity: 2000 }], owner: "s-hannah", lines: [quoteLine(0, 2000, 0.12)], delivery: 0, value: 0, dispatch: "Within 3 to 4 weeks", paymentTerms: "Card before dispatch", history: [{ at: ago(3, 15), label: "Request received from the made-to-order page" }, { at: ago(2, 9), label: "Assigned to Hannah Clarke" }] },
  { id: "Q-2049", createdAt: ago(5, 9), status: "sent", source: "trade", customer: { name: "Ana Ferreira", email: "wardrobe@theatreroyal.example", company: "Theatre Royal Wardrobe", userId: "c-theatre" }, items: [{ name: "Invisible zips, 22 cm, assorted", quantity: 600 }, { name: "Coats Epic 120, 20 shades", quantity: 40, unit: "cones" }], owner: "s-aisha", lines: [quoteLine(4, 600, 0.15), quoteLine(11, 40, 0.15)], delivery: 0, dispatch: "Within 5 working days", paymentTerms: "30 days on account", reply: "Thanks Ana, here are our prices for the spring season. Delivery is free.", sentAt: ago(4, 16), history: [{ at: ago(5, 9), label: "Request received from the trade portal" }, { at: ago(4, 16), label: "Quotation sent by Aisha Malik" }] },
  { id: "Q-2047", createdAt: ago(4, 10), status: "in_review", source: "product", customer: { name: "David Harlow", email: "purchasing@harlowupholstery.example", company: "Harlow Upholstery Ltd" }, items: [{ name: "No.5 nylon coil zip, closed end", quantity: 5000 }], message: "We need 5,000 zips in navy and charcoal for a sofa range starting in January. Could you quote with delivery by 8 January? Two drops would suit us.", owner: "s-hannah", lines: [quoteLine(1, 3000, 0.17, "Navy, auto-lock"), quoteLine(2, 2000, 0.17, "Charcoal, auto-lock")], delivery: 0, dispatch: "Within 5 working days", paymentTerms: "30 days on account", reply: "Thanks David, here is our price for the January range. Prices hold until the date below and include free pallet delivery.", history: [{ at: ago(4, 10), label: "Request received from the website" }, { at: ago(3, 8), label: "Assigned to Hannah Clarke" }, { at: ago(1, 9), label: "Draft saved by Hannah Clarke" }] },
  { id: "Q-2045", createdAt: ago(9, 14), status: "accepted", source: "quick-order", customer: { name: "James Holt", email: "buying@northgate.example", company: "Northgate Uniforms Ltd", userId: "c-northgate" }, items: [{ name: "VELCRO® Brand flame-retardant hook and loop 50 mm", quantity: 800, unit: "m" }], owner: "s-aisha", lines: [quoteLine(10, 800, 0.22)], delivery: 0, value: 2380, dispatch: "Within 5 working days", paymentTerms: "30 days on account", sentAt: ago(8, 12), history: [{ at: ago(9, 14), label: "Request received from the trade portal" }, { at: ago(8, 12), label: "Quotation sent by Aisha Malik" }, { at: ago(6, 10), label: "Accepted by the customer" }] },
];

// Quote values follow their lines
for (const q of quotes) {
  if (q.lines?.length) q.value = roundMoney(q.lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) + (q.delivery ?? 0));
}


const faqs: Faq[] = [
  { id: "f1", question: "Do you sell zips cut to length?", answer: "Yes. Every YKK zip can be cut to your length, with your choice of tape colour, slider and stoppers. Made-to-order zips are dispatched in 3 to 4 weeks.", category: "Products", views: 1240, published: true },
  { id: "f2", question: "How do I open a trade account?", answer: "Apply from the Trade account page with your company name, VAT number and business details. We review applications within two working days. Approved accounts see trade prices and can pay on 30-day terms.", category: "Trade accounts", views: 980, published: true },
  { id: "f3", question: "What is the minimum order?", answer: "Most stock items have no minimum. Trade orders have a minimum order value of £50 ex. VAT, and made-to-order zips start at 10 pieces per specification.", category: "Ordering", views: 860, published: true },
  { id: "f4", question: "Do you ship to Europe?", answer: "Yes. We ship across the EU and worldwide. Delivery rates for your country are shown at checkout before you pay.", category: "Delivery", views: 640, published: true },
  { id: "f5", question: "Can you make labels with our logo?", answer: "Yes. We put your logo on zip pullers and sliders, developed with your designers from first sample to production. See Logo development for the steps.", category: "Products", views: 410, published: true },
  { id: "f6", question: "Can I return an order?", answer: "Unused stock items can be returned within 30 days. Made-to-order items can't be returned unless they're faulty.", category: "Delivery", views: 380, published: true },
  { id: "f7", question: "Can I order a sample first?", answer: "Trade customers can request one free sample per product. Retail customers can buy a single metre or piece to test.", category: "Ordering", views: 350, published: true },
];

const posts: Post[] = [
  { id: "p1", title: "How to choose the right zip for upholstery", slug: "guides/upholstery-zips", type: "Buying guide", author: "Aisha Malik", status: "live", updatedAt: ago(7), excerpt: "Coil, Vislon or metal: which zip suits cushions, covers and seating.", body: "" },
  { id: "p2", title: "Zip sizes explained: No.3, No.5 and No.8", slug: "guides/zip-sizes", type: "Buying guide", author: "Hannah Clarke", status: "live", updatedAt: ago(23), excerpt: "What the gauge number means and where each size works best.", body: "" },
  { id: "p3", title: "Satin or grosgrain? Ribbons for bridal work", slug: "blog/satin-or-grosgrain", type: "Blog post", author: "Aisha Malik", status: "scheduled", updatedAt: ago(3), excerpt: "Finish, drape and how each ribbon takes a bow.", body: "" },
  { id: "p4", title: "Custom logo labels, from artwork to delivery", slug: "guides/custom-logo-labels", type: "Buying guide", author: "Hannah Clarke", status: "draft", updatedAt: ago(4), excerpt: "The steps from your artwork to branded pullers.", body: "" },
  { id: "p5", title: "Our Christmas dispatch dates", slug: "blog/christmas-dispatch-2026", type: "Blog post", author: "Hannah Clarke", status: "live", updatedAt: ago(15), excerpt: "Last order dates for UK, EU and worldwide delivery.", body: "" },
  { id: "p6", title: "How paying on account works for trade", slug: "guides/trade-accounts", type: "Buying guide", author: "Hannah Clarke", status: "live", updatedAt: ago(44), excerpt: "Credit limits, statements and 30-day terms.", body: "" },
];

const coupons: Coupon[] = [
  { code: "WELCOME10", kind: "percent", value: 10, minSpend: 0, audience: "new", description: "10% off first order", endsAt: null, used: 412, active: true },
  { code: "TRADE50", kind: "fixed", value: 50, minSpend: 1000, audience: "trade", description: "£50 off over £1,000", endsAt: new Date(NOW + 26 * day).toISOString(), used: 38, active: true },
  { code: "BRIDAL15", kind: "percent", value: 15, minSpend: 0, audience: "everyone", description: "15% off bridal", endsAt: new Date(NOW + 41 * day).toISOString(), used: 96, active: true },
  { code: "FREESHIP30", kind: "free_shipping", value: 0, minSpend: 30, audience: "everyone", description: "Free UK delivery", endsAt: new Date(NOW - 5 * day).toISOString(), used: 1204, active: false },
];

const shipping: ShippingZone[] = [
  { id: "uk", name: "United Kingdom", countries: "England, Scotland, Wales, Northern Ireland", rates: [{ id: "standard", label: "UK standard", price: 6.95, eta: "2 to 3 working days" }, { id: "express", label: "UK next day", price: 12.5, eta: "Next working day, order by 2pm" }], freeOver: 150, active: true },
  { id: "eu", name: "European Union", countries: "All EU member states", rates: [{ id: "standard", label: "EU tracked", price: 18.5, eta: "4 to 6 working days" }, { id: "express", label: "EU express", price: 32, eta: "2 to 3 working days" }], freeOver: 750, active: true },
  { id: "world", name: "Rest of the world", countries: "Everywhere else", rates: [{ id: "standard", label: "International tracked", price: 34, eta: "6 to 10 working days" }, { id: "express", label: "International express", price: 58, eta: "3 to 5 working days" }], freeOver: null, active: true },
];

const priceLists: PriceListInfo[] = [
  { id: "retail", name: "Retail", note: "Default for every shopper", appliesTo: "Retail customers", discount: 0 },
  { id: "trade-standard", name: "Trade standard", note: "Approved trade accounts", appliesTo: "Trade accounts", discount: 0.15 },
  { id: "trade-gold", name: "Trade gold", note: "Spend over £20,000 a year", appliesTo: "Chosen trade accounts", discount: 0.22 },
];

const customerPrices: CustomerPrice[] = [
  { id: "cp-1", customerId: "c-theatre", slug: products[4 % products.length].slug, price: 0.28, validUntil: new Date(NOW + 116 * day).toISOString() },
  { id: "cp-2", customerId: "c-northgate", slug: products[1 % products.length].slug, price: 0.36, validUntil: new Date(NOW + 207 * day).toISOString() },
  { id: "cp-3", customerId: "c-marlow", slug: products[47 % products.length].slug, price: 0.9, validUntil: null },
];

// Units in stock, the same on every start so screenshots match
function sampleStock(slug: string, index: number) {
  if (index % 17 === 6) return 0;
  if (index % 11 === 4) return 120 + (index % 5) * 40;
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return 600 + (h % 40) * 250;
}

const modelSeeds: [number, Partial<ProductModel>][] = [
  [0, { status: "live", sizeMb: 2.4, polygons: 38200, textures: "3 at 2K", opens: 1120 }],
  [1, { status: "live", sizeMb: 1.9, polygons: 31400, textures: "3 at 2K", opens: 860 }],
  [9, { status: "live", sizeMb: 3.1, polygons: 44000, textures: "2 at 2K", opens: 640 }],
  [45, { status: "live", sizeMb: 1.2, polygons: 18600, textures: "2 at 2K", opens: 410 }],
  [10, { status: "review", sizeMb: 2.2, polygons: 26100, textures: "3 at 2K", opens: 0 }],
  [8, { status: "review", sizeMb: 1.6, polygons: 22800, textures: "2 at 2K", opens: 0 }],
  [2, { status: "too_large", sizeMb: 4.8, polygons: 61300, textures: "4 at 4K", opens: 0 }],
  [48, { status: "to_upload", opens: 0 }],
];

function buildModels(): ProductModel[] {
  return modelSeeds.map(([index, m], i) => {
    const p = products[index % products.length];
    const uploaded = m.status !== "to_upload";
    return {
      id: `m-${i + 1}`,
      slug: p.slug,
      file: uploaded ? `${p.slug.slice(0, 28)}.glb` : null,
      sizeMb: m.sizeMb ?? null,
      polygons: m.polygons ?? null,
      textures: m.textures ?? null,
      status: m.status ?? "to_upload",
      opens: m.opens ?? 0,
      updatedAt: ago(i + 2),
    };
  });
}

const ai: AiSettings = {
  assistants: [
    { id: "support", name: "Customer support", description: "Delivery, returns and account questions", live: true, headline: { value: 1126, label: "chats, 30 days" }, stats: [{ label: "Solved without staff", value: "91%" }, { label: "Handed to staff", value: "38" }, { label: "Average reply", value: "2.1 s" }] },
    { id: "compare", name: "Product comparison", description: "Compares sizes, materials and prices", live: true, headline: { value: 412, label: "chats, 30 days" }, stats: [{ label: "Solved without staff", value: "96%" }, { label: "Handed to staff", value: "6" }, { label: "Most compared", value: "Zip gauges" }] },
    { id: "recommend", name: "Recommendations", description: "Suggests matching items on product pages", live: true, headline: { value: 2870, label: "suggestions, 30 days" }, stats: [{ label: "Added to basket", value: "12%" }, { label: "Sales influenced", value: "£3,940" }, { label: "Shown on", value: "Product, basket" }] },
    { id: "orders", name: "Order and shopping", description: "Tracks orders, reorders and starts quotes", live: true, headline: { value: 694, label: "chats, 30 days" }, stats: [{ label: "Solved without staff", value: "88%" }, { label: "Handed to staff", value: "41" }, { label: "Order look-ups", value: "212" }] },
  ],
  tone: "Friendly and expert, British English",
  handoverOnRequest: true,
  handoverOnProblems: true,
  handoverWhenUnsure: true,
  showTradePrices: true,
  handoverEmail: "help@an-trimmings.example",
  budget: 300,
  spent: 184,
  messages: 18420,
  conversations: [
    { id: "cv-1", question: "Can I get the No.5 zip in rose gold?", who: "Retail shopper", at: ago(0, 9, 41), assistant: "Product comparison", reason: "Not sure of answer", reviewed: false },
    { id: "cv-2", question: "Order AN-10462 arrived with a broken slider", who: "Theatre Royal Wardrobe", at: ago(0, 8, 20), assistant: "Customer support", reason: "Handed to staff", reviewed: false },
    { id: "cv-3", question: "Why is my trade price higher this month?", who: "Dunmore Textiles", at: ago(1, 17, 5), assistant: "Order and shopping", reason: "Customer unhappy", reviewed: false },
    { id: "cv-4", question: "Do you make woven labels under 500?", who: "Retail shopper", at: ago(1, 11, 52), assistant: "Customer support", reason: "Not sure of answer", reviewed: false },
  ],
};

export const notificationDefaults: Record<string, boolean> = {
  staffNewOrder: true,
  staffNewQuote: true,
  staffTradeApplication: true,
  staffLowStock: true,
  staffAiHandover: true,
  staffDailySummary: false,
  customerConfirmation: true,
  customerDispatched: true,
  customerQuoteReady: true,
  customerTradeApproved: true,
  customerPaymentReminder: true,
  customerBasketReminder: false,
};

export function createSeed(): StoreData {
  const production = process.env.NODE_ENV === "production";
  const demoHash = production ? "" : hashPasswordSync(DEMO_PASSWORD);

  const customers = customerSeeds.map((s) => ({
    id: s.id,
    email: s.email,
    name: s.name,
    company: s.company,
    vatNumber: s.vat,
    businessType: s.businessType,
    type: s.type,
    status: s.status,
    priceList: s.priceList,
    terms: s.terms,
    creditLimit: s.credit ?? 0,
    createdAt: ago(s.joinedDaysAgo),
    emailVerified: true,
    marketing: false,
    addresses: [address(s.name, s.company, `${10 + s.joinedDaysAgo % 80} Market Street`, s.city, s.postcode)],
    // Only the demo accounts can sign in; the rest have no password
    passwordHash: demoAccounts.has(s.id) ? demoHash : "",
  }));
  // Production starts without the sample people
  const live = production ? [] : customers;

  return {
    version: STORE_VERSION,
    nextOrder: 10483,
    nextQuote: 2052,
    orders: production ? [] : [...buildOrders(customers), ...buildHistory(customers)],
    quotes: production ? [] : quotes,
    enquiries: [],
    customers: live,
    staff: production
      ? []
      : [
          { id: "s-hannah", email: "hannah.clarke@an-trimmings.example", name: "Hannah Clarke", role: "super_admin", passwordHash: demoHash, lastActiveAt: ago(0), status: "active", twoStep: true },
          { id: "s-aisha", email: "aisha.malik@an-trimmings.example", name: "Aisha Malik", role: "order_manager", passwordHash: "", lastActiveAt: ago(0, 9, 30), status: "active", twoStep: true },
          { id: "s-sam", email: "sam.turner@an-trimmings.example", name: "Sam Turner", role: "order_manager", passwordHash: "", lastActiveAt: ago(0, 8, 45), status: "active", twoStep: true },
          { id: "s-ravi", email: "ravi.mehta@an-trimmings.example", name: "Ravi Mehta", role: "product_manager", passwordHash: "", lastActiveAt: ago(1, 16, 40), status: "active", twoStep: true },
          { id: "s-grace", email: "grace.oneill@an-trimmings.example", name: "Grace O'Neill", role: "marketing_manager", passwordHash: "", lastActiveAt: ago(2, 10, 5), status: "active", twoStep: false },
          { id: "s-daniel", email: "daniel.brooks@an-trimmings.example", name: "Daniel Brooks", role: "ai_manager", passwordHash: "", lastActiveAt: ago(2, 8, 10), status: "active", twoStep: true },
          { id: "s-tom", email: "tom.hughes@an-trimmings.example", name: "Tom Hughes", role: "product_manager", passwordHash: "", status: "invited", twoStep: false },
        ],
    productEdits: {},
    catalog: { categories: {}, collections: {}, products: [] },
    stock: Object.fromEntries(products.map((p, i) => [p.slug, sampleStock(p.slug, i)])),
    priceLists,
    customerPrices: production ? [] : customerPrices,
    models: production ? [] : buildModels(),
    ai,
    content: {
      announcements: [
        { id: "a1", text: "Trade accounts get trade pricing and 30-day terms", link: { label: "Apply now", href: "/trade-account" }, active: true },
        { id: "a2", text: "Zips cut to length and threads matched to your colour card", link: { label: "Made to order", href: "/made-to-order" }, active: true },
        { id: "a3", text: "Free UK delivery on orders over £150 ex. VAT", link: { label: "Delivery details", href: "/delivery-and-returns" }, active: true },
      ],
      hero: {
        lines: ["The Details", "That Make", "The Product"],
        intro:
          "We supply high quality fasteners, textiles and trimmings to manufacturers, designers and brands. With dependable stock and expert service, we help you finish every product with confidence.",
      },
      faqs,
      posts,
    },
    coupons,
    shipping,
    settings: {
      vatRate: 0.2,
      pricesShown: "ex",
      minOrderValue: 50,
      retailMinOrderValue: 0,
      defaultMoq: 10,
      lowStockDefault: 500,
      payments: { card: true, wallets: true, paypal: true, bankTransfer: true, account: true },
      storeEmail: "sales@an-trimmings.example",
      dispatchCutOff: "14:00",
      storeName: "A&N Trimmings",
      legalName: "A&N Trimmings Ltd",
      ordersEmail: "orders@an-trimmings.example",
      vatNumber: "",
      invoicePrefix: "AN-INV-",
      invoiceFooter: "Thank you for your order. Payment terms are shown above. Questions: accounts@an-trimmings.example",
      attachInvoice: true,
      defaultCreditLimit: 5000,
      holdWhenOverdue: true,
      paymentReminders: true,
      announcementBar: true,
      showStock: true,
      maintenance: false,
      notifications: { ...notificationDefaults },
      cookieBanner: true,
      keepRecordsYears: 6,
      closeInactiveYears: 3,
    },
    activity: production
      ? []
      : [
          { at: ago(0, 11, 5), who: "Sam Turner", what: "started picking AN-10482" },
          { at: ago(1, 10, 5), who: "Grace O'Neill", what: "scheduled the post Satin or grosgrain?" },
          { at: ago(2, 15, 20), who: "Hannah Clarke", what: "invited Tom Hughes as Product manager" },
          { at: ago(2, 9, 14), who: "Aisha Malik", what: "refunded £9.99 on AN-10477" },
          { at: ago(5, 16, 40), who: "Ravi Mehta", what: "changed tier prices on Double-faced satin ribbon" },
          { at: ago(6, 15, 30), who: "Daniel Brooks", what: "updated the AI hand-over rules" },
        ],
  };
}

export const STORE_VERSION = 4;
