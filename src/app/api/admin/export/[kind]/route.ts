import type { NextRequest } from "next/server";
import { catalogFrom } from "@/lib/catalog/source";
import { roundMoney } from "@/lib/catalog/pricing";
import { adminRead, counts, csv, customerTotals, netOf, productRows } from "@/lib/server/admin";
import { ApiError, handle, rateLimit } from "@/lib/server/security";
import { readStore } from "@/lib/server/store";
import { orderStatusLabels, paymentLabels, priceListLabels, quoteStatusLabels, type AdminArea } from "@/lib/store/types";

const day = (iso: string) => iso.slice(0, 10);

const areaFor: Record<string, AdminArea> = {
  orders: "orders",
  customers: "customers",
  products: "products",
  quotes: "quotes",
  "sales-by-product": "reports",
  "vat-summary": "reports",
  "stock-valuation": "reports",
  "quote-conversion": "reports",
  "customer-spend": "reports",
};

// GET /api/admin/export/:kind: CSV downloads for the admin lists and the
// saved reports. ?from=YYYY-MM-DD&to=YYYY-MM-DD limits orders by date.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/export/[kind]">) {
  return handle(async () => {
    rateLimit(req, "admin-export", 30, 60_000);
    const { kind } = await ctx.params;
    const area = areaFor[kind];
    if (!area) throw new ApiError(404, "not_found", "There's no export with that name.");
    await adminRead(area);
    const data = await readStore();
    const params = req.nextUrl.searchParams;
    const from = params.get("from");
    const to = params.get("to");
    const orders = data.orders.filter((o) => (!from || day(o.createdAt) >= from) && (!to || day(o.createdAt) <= to));
    const stamp = new Date().toISOString().slice(0, 10);
    // ?ids= the rows ticked in a list
    const picked = new Set((params.get("ids") ?? "").split(",").filter(Boolean).slice(0, 500));

    switch (kind) {
      case "orders": {
        // ?status= one status
        const status = params.get("status");
        const list = orders.filter((o) => (!status || o.status === status) && (!picked.size || picked.has(o.id)));
        return csv(
          `orders-${stamp}.csv`,
          ["Order", "Date", "Customer", "Email", "Type", "Items", "Payment", "Subtotal", "Discount", "Delivery", "VAT", "Total", "Status", "PO"],
          list.map((o) => [o.id, day(o.createdAt), o.customer.company ?? o.customer.name, o.customer.email, o.customer.type, o.lines.length, paymentLabels[o.payment.method], o.subtotal, o.discount, o.shipping, o.vat, o.total, orderStatusLabels[o.status], o.poNumber]),
        );
      }
      case "customers": {
        const totals = customerTotals(data);
        return csv(
          `customers-${stamp}.csv`,
          ["Name", "Company", "Email", "Type", "Status", "Price list", "Terms", "Credit limit", "Orders", "Lifetime spend", "Joined"],
          data.customers.filter((c) => !picked.size || picked.has(c.id)).map((c) => [c.name, c.company, c.email, c.type, c.status, priceListLabels[c.priceList], c.terms, c.creditLimit, totals.get(c.id)?.orders ?? 0, totals.get(c.id)?.spend ?? 0, day(c.createdAt)]),
        );
      }
      case "products":
      case "stock-valuation":
        return csv(
          `${kind}-${stamp}.csv`,
          ["Product", "SKU", "Category", "Status", "Stock", "Low stock alert", "Retail price", "Trade from", "Stock value at retail"],
          productRows(data).filter((p) => !picked.size || picked.has(p.slug)).map((p) => [p.name, p.sku, catalogFrom(data).categories.find((c) => c.slug === p.categorySlug)?.name ?? p.categorySlug, p.status, p.madeToOrder ? "Made to order" : p.stock, p.lowStock, p.retail, p.tradeFrom, p.madeToOrder ? "" : roundMoney(p.stock * p.retail)]),
        );
      case "quotes":
      case "quote-conversion":
        return csv(
          `${kind}-${stamp}.csv`,
          ["Quote", "Received", "Customer", "Email", "Value", "Status", "Sent", "Order"],
          data.quotes.map((q) => [q.id, day(q.createdAt), q.customer.company ?? q.customer.name, q.customer.email, q.value ?? "", quoteStatusLabels[q.status], q.sentAt ? day(q.sentAt) : "", q.orderId ?? ""]),
        );
      case "sales-by-product": {
        const rows = new Map<string, { name: string; sku: string; quantity: number; net: number }>();
        for (const o of orders.filter(counts)) {
          for (const l of o.lines) {
            const r = rows.get(l.slug) ?? { name: l.name, sku: l.sku, quantity: 0, net: 0 };
            r.quantity += l.quantity;
            r.net = roundMoney(r.net + l.lineTotal);
            rows.set(l.slug, r);
          }
        }
        return csv(`sales-by-product-${stamp}.csv`, ["Product", "SKU", "Units", "Net sales"], [...rows.values()].sort((a, b) => b.net - a.net).map((r) => [r.name, r.sku, r.quantity, r.net]));
      }
      case "vat-summary": {
        const sales = orders.filter(counts);
        const uk = sales.filter((o) => o.zone === "uk");
        const exports = sales.filter((o) => o.zone !== "uk");
        const sum = (list: typeof sales, f: (o: (typeof sales)[number]) => number) => roundMoney(list.reduce((s, o) => s + f(o), 0));
        return csv(`vat-summary-${stamp}.csv`, ["Where", "Orders", "Net sales and delivery", "VAT"], [
          ["United Kingdom (standard rate)", uk.length, sum(uk, (o) => netOf(o) + o.shipping), sum(uk, (o) => o.vat)],
          ["Exports (zero-rated)", exports.length, sum(exports, (o) => netOf(o) + o.shipping), 0],
        ]);
      }
      case "customer-spend": {
        const totals = customerTotals(data);
        return csv(
          `customer-spend-${stamp}.csv`,
          ["Customer", "Type", "Orders", "Lifetime spend", "Last order"],
          data.customers
            .map((c) => [c.company ?? c.name, c.type, totals.get(c.id)?.orders ?? 0, totals.get(c.id)?.spend ?? 0, totals.get(c.id)?.last ? day(totals.get(c.id)!.last!) : ""] as const)
            .sort((a, b) => Number(b[3]) - Number(a[3])),
        );
      }
    }
    throw new ApiError(404, "not_found", "There's no export with that name.");
  });
}
