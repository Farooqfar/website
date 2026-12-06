import type { NextRequest } from "next/server";
import { canView } from "@/config/admin";
import { adminRead, productRows } from "@/lib/server/admin";
import { handle, json, rateLimit } from "@/lib/server/security";
import { readStore } from "@/lib/server/store";

// GET /api/admin/search?q=: the search box at the top of the admin.
// Orders by number, customer or email; customers; products by name or SKU.
// Each group only for staff whose role can open that area.
export async function GET(req: NextRequest) {
  return handle(async () => {
    rateLimit(req, "admin-search", 240, 60_000);
    const staff = await adminRead();
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 80);
    if (q.length < 2) return json({ orders: [], customers: [], products: [] });
    const data = await readStore();
    const has = (...values: (string | undefined)[]) => values.some((v) => v?.toLowerCase().includes(q));

    const orders = canView(staff.role, "orders")
      ? data.orders
          .filter((o) => has(o.id, o.customer.name, o.customer.email, o.customer.company, o.poNumber))
          .slice(0, 5)
          .map((o) => ({ id: o.id, label: o.id, detail: `${o.customer.company ?? o.customer.name} · ${o.status.replace("_", " ")}`, href: `/admin/orders/${o.id}` }))
      : [];
    const customers = canView(staff.role, "customers")
      ? data.customers
          .filter((c) => has(c.name, c.email, c.company))
          .slice(0, 5)
          .map((c) => ({ id: c.id, label: c.company ?? c.name, detail: c.email, href: `/admin/customers/${c.id}` }))
      : [];
    const products = canView(staff.role, "products")
      ? productRows(data)
          .filter((p) => has(p.name, p.sku, p.brand))
          .slice(0, 5)
          .map((p) => ({ id: p.slug, label: p.name, detail: p.sku, href: `/admin/products/${p.slug}` }))
      : [];
    return json({ orders, customers, products });
  });
}
