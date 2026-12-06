import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, Empty, NoAccess, PageHeader, Pagination, TabLinks } from "@/components/admin/AdminUI";
import { FilterBar } from "@/components/admin/AdminShell";
import NewQuoteDialog from "@/components/admin/NewQuoteDialog";
import OrdersTable, { type OrderRow } from "@/components/admin/OrdersTable";
import { ADMIN_PAGE_SIZE, canChange } from "@/config/admin";
import { requestTime, requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { orderStatusLabels, paymentLabels, PAYMENT_METHODS, type Order, type OrderStatus } from "@/lib/store/types";

export const metadata: Metadata = { title: "Orders" };

const DAY = 24 * 60 * 60 * 1000;
const TABS: { value: string; label: string; statuses: OrderStatus[] }[] = [
  { value: "", label: "All", statuses: [] },
  { value: "awaiting_payment", label: "Awaiting payment", statuses: ["awaiting_payment"] },
  { value: "paid", label: "Paid", statuses: ["paid"] },
  { value: "processing", label: "Processing", statuses: ["processing"] },
  { value: "on_account", label: "On account", statuses: ["on_account"] },
  { value: "shipped", label: "Shipped", statuses: ["shipped", "delivered"] },
  { value: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { value: "refunded", label: "Refunded", statuses: ["refunded"] },
];
const RANGES = [
  { value: "", label: "Last 30 days", days: 30 },
  { value: "7", label: "Last 7 days", days: 7 },
  { value: "90", label: "Last 90 days", days: 90 },
  { value: "365", label: "Last 12 months", days: 365 },
  { value: "all", label: "Any time", days: 0 },
];
const longDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
const rowDate = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Orders({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff, allowed } = await requireAdminPage("/admin/orders", "orders");
  if (!allowed) return <NoAccess area="orders" />;
  const params = await searchParams;
  const status = TABS.find((t) => t.value === one(params.status)) ?? TABS[0];
  const range = RANGES.find((r) => r.value === one(params.date)) ?? RANGES[0];
  const type = one(params.type);
  const method = one(params.payment);
  const q = one(params.q).trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);

  const data = await readStore();
  const now = requestTime();
  const since = range.days ? now - range.days * DAY : 0;
  const matches = (o: Order) =>
    new Date(o.createdAt).getTime() >= since &&
    (!type || o.customer.type === type) &&
    (!method || o.payment.method === method) &&
    (!q ||
      o.id.toLowerCase().includes(q) ||
      o.customer.name.toLowerCase().includes(q) ||
      (o.customer.company ?? "").toLowerCase().includes(q) ||
      o.customer.email.includes(q) ||
      (o.poNumber ?? "").toLowerCase().includes(q) ||
      o.lines.some((l) => l.sku.toLowerCase().includes(q)));
  const base = data.orders.filter(matches).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const list = status.statuses.length ? base.filter((o) => status.statuses.includes(o.status)) : base;
  const pageCount = Math.max(1, Math.ceil(list.length / ADMIN_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows: OrderRow[] = list.slice((current - 1) * ADMIN_PAGE_SIZE, current * ADMIN_PAGE_SIZE).map((o) => ({
    id: o.id,
    date: rowDate(o.createdAt),
    customer: o.customer.company ?? o.customer.name,
    email: o.customer.email,
    type: o.customer.type,
    items: o.lines.length,
    payment: paymentLabels[o.payment.method],
    total: o.total,
    status: o.status,
    statusLabel: orderStatusLabels[o.status],
    invoice: o.status !== "cancelled",
  }));

  const href = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (one(v) && k !== "page") next.set(k, one(v));
    for (const [k, v] of Object.entries(changes)) {
      if (v === "" || v === 1) next.delete(k);
      else next.set(k, String(v));
    }
    return `/admin/orders${next.size ? `?${next}` : ""}`;
  };
  const exportHref = `/api/admin/export/orders?${new URLSearchParams({
    ...(since ? { from: new Date(since).toISOString().slice(0, 10) } : {}),
    ...(status.statuses.length === 1 ? { status: status.statuses[0] } : {}),
  })}`;
  const customers = data.customers
    .filter((c) => c.status === "active")
    .map((c) => ({ id: c.id, name: c.name, email: c.email, company: c.company }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        text={
          range.days
            ? `${base.length.toLocaleString("en-GB")} order${base.length === 1 ? "" : "s"} from ${longDate(since)} to ${longDate(now)}`
            : `${base.length.toLocaleString("en-GB")} orders in total`
        }
        actions={
          <>
            <AdminLinkButton href={exportHref} icon="download">
              Export CSV
            </AdminLinkButton>
            {canChange(staff.role, "quotes") && <NewQuoteDialog customers={customers} intent="order" />}
          </>
        }
      />

      <TabLinks
        label="Order status"
        tabs={TABS.map((t) => ({
          label: t.label,
          count: t.statuses.length ? base.filter((o) => t.statuses.includes(o.status)).length : base.length,
          href: href({ status: t.value }),
          active: t === status,
        }))}
      />

      <section aria-label="Order list" className="border border-[#e2e6ec] bg-white">
        <FilterBar
          search="Search by order, customer or SKU"
          filters={[
            { name: "type", label: "Customer", options: [{ value: "", label: "All types" }, { value: "trade", label: "Trade" }, { value: "retail", label: "Retail" }] },
            { name: "payment", label: "Payment", options: [{ value: "", label: "All methods" }, ...PAYMENT_METHODS.map((m) => ({ value: m, label: paymentLabels[m] }))] },
            { name: "date", label: "Date", options: RANGES.map((r) => ({ value: r.value, label: r.label })) },
          ]}
        />
        {rows.length ? (
          <>
            <OrdersTable rows={rows} />
            <Pagination page={current} pageCount={pageCount} total={list.length} noun="orders" pageSize={ADMIN_PAGE_SIZE} hrefFor={(p) => href({ page: p })} />
          </>
        ) : (
          <Empty
            icon="cart"
            title={q ? `No orders match “${one(params.q)}”` : "No orders here"}
            text={q ? "Try the order number, the company name or a SKU." : "Try a longer date range or another status."}
            action={<AdminLinkButton href="/admin/orders?date=all">Show every order</AdminLinkButton>}
          />
        )}
      </section>
    </div>
  );
}

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}
