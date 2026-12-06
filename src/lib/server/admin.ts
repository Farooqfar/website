import "server-only";
import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { canView } from "@/config/admin";
import { roundMoney } from "@/lib/catalog/pricing";
import { catalogFrom } from "@/lib/catalog/source";
import { cacheTags } from "@/lib/query/keys";
import { currentStaff, staffFor } from "@/lib/server/auth";
import { guardWrite } from "@/lib/server/security";
import { readSession } from "@/lib/server/session";
import type { StoreData } from "@/lib/server/store";
import type { AdminArea, Order, Staff } from "@/lib/store/types";

// Shared helpers for the admin dashboard: guards for its pages and API
// routes, cache expiry so the storefront picks up a change on its next
// request, CSV export and the figures the dashboard shows.

// The time of this request. Admin pages are server components that render
// once per request, so reading the clock here is safe (the React purity
// lint rule is about client components that re-render).
export function requestTime() {
  return Date.now();
}

// ------------------------------------------------------------------ guards

// Admin pages: signed-in staff only, and only areas their role can see.
// Returns null when the role can't open this area (the page says so).
export async function requireAdminPage(next: string, area?: AdminArea): Promise<{ staff: Staff; allowed: boolean }> {
  const staff = await currentStaff();
  if (!staff) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  return { staff, allowed: !area || canView(staff.role, area) };
}

// Admin writes: same origin, rate limit, CSRF, then the role check
export async function adminWrite(req: NextRequest, area: AdminArea | undefined, name: string, limit = 120) {
  const session = await guardWrite(req, `admin-${name}`, { limit, windowMs: 60_000 });
  const staff = await staffFor(session.staffId, area);
  return { session, staff };
}

// Admin reads from API routes (search, exports)
export async function adminRead(area?: AdminArea): Promise<Staff> {
  const session = await readSession();
  const staff = await staffFor(session?.staffId);
  if (area && !canView(staff.role, area)) await staffFor(session?.staffId, area);
  return staff;
}

// The storefront caches catalogue, content and settings reads. After a
// change the tag expires at once, so the next visitor sees the new version.
export function expire(...tags: string[]) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}

export { cacheTags };

// --------------------------------------------------------------------- CSV

const cell = (value: unknown) => {
  if (value === null || value === undefined) return "";
  let text = String(value);
  // Spreadsheet formula injection: a cell starting with = + - @ runs as a formula
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function csv(filename: string, header: string[], rows: readonly (readonly unknown[])[]) {
  const body = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(`﻿${body}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

// ----------------------------------------------------------------- figures

const DAY = 24 * 60 * 60 * 1000;

// Orders that count as sales: not cancelled, not refunded
export const counts = (o: Order) => o.status !== "cancelled" && o.status !== "refunded";
export const netOf = (o: Order) => roundMoney(o.subtotal - o.discount);

export function inRange(orders: Order[], from: number, to: number) {
  return orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= from && t < to;
  });
}

export function change(now: number, before: number) {
  if (!before) return null;
  return Math.round(((now - before) / before) * 1000) / 10;
}

// Numbers on the sidebar: orders to pack, quotes waiting, trade applications
export function navCounts(data: StoreData) {
  return {
    orders: data.orders.filter((o) => o.status === "paid" || o.status === "processing" || o.status === "on_account").filter((o) => !o.tracking).length,
    quotes: data.quotes.filter((q) => q.status === "new" || q.status === "in_review").length,
    customers: data.customers.filter((c) => c.status === "pending").length,
  };
}

export function periodSummary(data: StoreData, days: number) {
  const now = Date.now();
  const current = inRange(data.orders, now - days * DAY, now + DAY);
  const previous = inRange(data.orders, now - 2 * days * DAY, now - days * DAY);
  const revenue = (list: Order[]) => roundMoney(list.filter(counts).reduce((s, o) => s + netOf(o), 0));
  return {
    revenue: revenue(current),
    revenueChange: change(revenue(current), revenue(previous)),
    orders: current.length,
    ordersChange: change(current.length, previous.length),
    from: new Date(now - days * DAY).toISOString(),
  };
}

// Net sales by month for the last twelve months, split by customer type
export function monthlyRevenue(data: StoreData) {
  const months: { key: string; label: string; trade: number; retail: number }[] = [];
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  for (let i = 11; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    months.push({
      key: `${m.getFullYear()}-${m.getMonth()}`,
      label: m.toLocaleDateString("en-GB", { month: "short" }),
      trade: 0,
      retail: 0,
    });
  }
  const index = new Map(months.map((m, i) => [m.key, i]));
  for (const o of data.orders.filter(counts)) {
    const t = new Date(o.createdAt);
    const i = index.get(`${t.getFullYear()}-${t.getMonth()}`);
    if (i === undefined) continue;
    months[i][o.customer.type] += netOf(o);
  }
  return months.map((m) => ({ ...m, trade: roundMoney(m.trade), retail: roundMoney(m.retail) }));
}

export function topProducts(data: StoreData, days: number, limit = 5) {
  const from = Date.now() - days * DAY;
  const totals = new Map<string, { slug: string; name: string; image: string; unit: string; quantity: number; net: number }>();
  for (const o of data.orders.filter(counts)) {
    if (new Date(o.createdAt).getTime() < from) continue;
    for (const l of o.lines) {
      const t = totals.get(l.slug) ?? { slug: l.slug, name: l.name, image: l.image.src, unit: l.unit, quantity: 0, net: 0 };
      t.quantity += l.quantity;
      t.net += l.lineTotal;
      totals.set(l.slug, t);
    }
  }
  return [...totals.values()].sort((a, b) => b.quantity - a.quantity).slice(0, limit);
}

// Lifetime figures for each customer, by id
export function customerTotals(data: StoreData) {
  const map = new Map<string, { orders: number; spend: number; last: string | null }>();
  for (const o of data.orders) {
    if (!o.customer.userId) continue;
    const t = map.get(o.customer.userId) ?? { orders: 0, spend: 0, last: null };
    t.orders += 1;
    if (counts(o)) t.spend = roundMoney(t.spend + netOf(o));
    if (!t.last || o.createdAt > t.last) t.last = o.createdAt;
    map.set(o.customer.userId, t);
  }
  return map;
}

// Unpaid orders on account, by customer id
export function owedByCustomer(data: StoreData) {
  const map = new Map<string, { owed: number; overdue: number }>();
  const now = Date.now();
  for (const o of data.orders) {
    if (o.payment.status !== "on_account" || !counts(o) || !o.customer.userId) continue;
    const t = map.get(o.customer.userId) ?? { owed: 0, overdue: 0 };
    t.owed = roundMoney(t.owed + o.total);
    if (now - new Date(o.createdAt).getTime() > 30 * DAY) t.overdue = roundMoney(t.overdue + o.total);
    map.set(o.customer.userId, t);
  }
  return map;
}

// Product facts the admin lists show next to the catalogue's own data
export function productRows(data: StoreData) {
  const { products, custom } = catalogFrom(data);
  return products.map((p) => {
    const e = data.productEdits[p.slug];
    const tiers = e?.tiers?.length ? e.tiers : p.tiers;
    const stock = e?.stock ?? data.stock[p.slug] ?? 0;
    const lowStock = e?.lowStock ?? data.settings.lowStockDefault;
    const model = data.models.find((m) => m.slug === p.slug);
    const status = e?.status ?? "live";
    return {
      slug: p.slug,
      name: e?.name?.trim() || p.name,
      sku: p.sku,
      image: p.image.src,
      brand: p.brand,
      categorySlug: p.categorySlug,
      collectionSlug: p.collectionSlug,
      variants: p.options?.colours.length ?? p.choices?.groups.reduce((n, g) => n * Math.max(1, g.choices.length), 1) ?? 1,
      custom: custom.has(p.slug),
      unit: p.unit,
      retail: tiers[0].price,
      tradeFrom: roundMoney(tiers[tiers.length - 1].price * (1 - (data.priceLists.find((l) => l.id === "trade-gold")?.discount ?? 0))),
      stock,
      lowStock,
      madeToOrder: p.madeToOrder,
      model: model?.status ?? null,
      status,
      stockState: p.madeToOrder ? ("made" as const) : stock === 0 ? ("out" as const) : stock <= lowStock ? ("low" as const) : ("ok" as const),
      soldTo: { retail: e?.retail ?? true, trade: e?.trade ?? true },
      updatedAt: e?.updatedAt ?? null,
      updatedBy: e?.updatedBy ?? null,
    };
  });
}
export type ProductRow = ReturnType<typeof productRows>[number];

export const staffName = (data: StoreData, id: string | undefined) => data.staff.find((s) => s.id === id)?.name ?? "Unassigned";
