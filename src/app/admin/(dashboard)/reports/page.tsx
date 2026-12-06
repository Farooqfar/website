import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, Card, NoAccess, PageHeader, Stat, StatStrip, Trend, money, moneyShort, table } from "@/components/admin/AdminUI";
import Icon from "@/components/ui/Icon";
import { getCatalog } from "@/lib/catalog/source";
import { roundMoney } from "@/lib/catalog/pricing";
import { change, counts, netOf, requestTime, requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import type { Order } from "@/lib/store/types";

export const metadata: Metadata = { title: "Reports" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const iso = (d: Date) => d.toISOString().slice(0, 10);
const label = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// The period picker: whole months, or rolling windows
function periodOf(value: string) {
  const now = new Date();
  const startOfMonth = (offset: number) => new Date(now.getFullYear(), now.getMonth() + offset, 1);
  switch (value) {
    case "last-month": {
      const from = startOfMonth(-1);
      const to = startOfMonth(0);
      return { value, from, to, before: startOfMonth(-2), title: from.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) };
    }
    case "90": {
      const to = new Date(now.getTime() + 86_400_000);
      const from = new Date(to.getTime() - 90 * 86_400_000);
      return { value, from, to, before: new Date(from.getTime() - 90 * 86_400_000), title: "Last 90 days" };
    }
    case "365": {
      const to = new Date(now.getTime() + 86_400_000);
      const from = new Date(to.getTime() - 365 * 86_400_000);
      return { value, from, to, before: new Date(from.getTime() - 365 * 86_400_000), title: "Last 12 months" };
    }
    default: {
      const from = startOfMonth(0);
      // Compared with the same days of last month, not the whole month
      const before = startOfMonth(-1);
      const beforeTo = new Date(Math.min(from.getTime(), before.getTime() + (now.getTime() - from.getTime())));
      return { value: "", from, to: startOfMonth(1), before, beforeTo, title: `${from.toLocaleDateString("en-GB", { month: "long", year: "numeric" })} so far` };
    }
  }
}

const PERIODS = [
  { value: "", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "90", label: "90 days" },
  { value: "365", label: "12 months" },
];

async function Reports({ searchParams }: { searchParams: Promise<Search> }) {
  const { allowed } = await requireAdminPage("/admin/reports", "reports");
  if (!allowed) return <NoAccess area="reports" />;
  const params = await searchParams;
  const period = periodOf(one(params.period));
  const data = await readStore();
  const inPeriod = (o: Order, from: Date, to: Date) => {
    const t = new Date(o.createdAt).getTime();
    return t >= from.getTime() && t < to.getTime();
  };
  const orders = data.orders.filter((o) => counts(o) && inPeriod(o, period.from, period.to));
  const earlier = data.orders.filter((o) => counts(o) && inPeriod(o, period.before, ("beforeTo" in period && period.beforeTo) || period.from));
  const net = roundMoney(orders.reduce((s, o) => s + netOf(o), 0));
  const netBefore = roundMoney(earlier.reduce((s, o) => s + netOf(o), 0));
  const vat = roundMoney(orders.reduce((s, o) => s + o.vat, 0));
  const discounts = roundMoney(orders.reduce((s, o) => s + o.discount, 0));
  const exports = orders.filter((o) => o.zone !== "uk").length;

  const catalog = await getCatalog();
  const categoryOf = new Map(catalog.products.map((p) => [p.slug, p.categorySlug]));
  const categoryName = new Map(catalog.categories.map((c) => [c.slug, c.name]));
  const byCategory = new Map<string, number>();
  for (const o of orders) for (const l of o.lines) byCategory.set(categoryOf.get(l.slug) ?? "other", (byCategory.get(categoryOf.get(l.slug) ?? "other") ?? 0) + l.lineTotal);
  const cats = [...byCategory.entries()].map(([slug, value]) => ({ slug, name: categoryName.get(slug) ?? "Other", value: roundMoney(value) })).sort((a, b) => b.value - a.value);
  const catTotal = cats.reduce((s, c) => s + c.value, 0) || 1;
  const catMax = Math.max(1, ...cats.map((c) => c.value));

  const trade = roundMoney(orders.filter((o) => o.customer.type === "trade").reduce((s, o) => s + netOf(o), 0));
  const retail = roundMoney(net - trade);
  const top = new Map<string, number>();
  for (const o of orders.filter((x) => x.customer.type === "trade")) {
    const k = o.customer.company ?? o.customer.name;
    top.set(k, (top.get(k) ?? 0) + netOf(o));
  }
  const topTrade = [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const range = `from=${iso(period.from)}&to=${iso(new Date(period.to.getTime() - 86_400_000))}`;
  const saved = [
    { name: "Sales by product", note: "Every product, units and net sales", kind: "sales-by-product", dated: true },
    { name: "VAT return summary", note: "Sales and VAT by rate, UK and export", kind: "vat-summary", dated: true },
    { name: "Stock valuation", note: "Stock on hand at retail price", kind: "stock-valuation", dated: false },
    { name: "Quotation conversion", note: "Quotes sent, accepted and turned into orders", kind: "quote-conversion", dated: false },
    { name: "Customer spend", note: "Retail and trade, by account", kind: "customer-spend", dated: true },
    { name: "Orders", note: "Every order with totals and status", kind: "orders", dated: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        text={`Sales, stock, VAT and quotation reports, ready to export. ${label(period.from)} to ${label(new Date(Math.min(requestTime(), period.to.getTime() - 1)))}`}
        actions={
          <>
            <nav aria-label="Period" className="flex max-w-full overflow-x-auto border border-[#d5dbe3]">
              {PERIODS.map((p) => (
                <Link
                  key={p.value}
                  href={p.value ? `/admin/reports?period=${p.value}` : "/admin/reports"}
                  scroll={false}
                  aria-current={p.value === period.value ? "page" : undefined}
                  className={`flex h-10 shrink-0 items-center border-r border-[#d5dbe3] px-3.5 text-[13px] whitespace-nowrap last:border-r-0 ${p.value === period.value ? "bg-[#f2f4f7] font-medium text-navy" : "text-body hover:text-navy"}`}
                >
                  {p.label}
                </Link>
              ))}
            </nav>
            <AdminLinkButton href={`/api/admin/export/orders?${range}`} icon="download" variant="primary">
              Export orders
            </AdminLinkButton>
          </>
        }
      />

      <StatStrip>
        <Stat label="Net sales" value={moneyShort(net)} note={<Trend value={change(net, netBefore)} suffix={period.value ? "vs the period before" : "vs the same days last month"} />} />
        <Stat label="VAT collected" value={moneyShort(vat)} note={`${Math.round(data.settings.vatRate * 100)}% rate${exports ? `, ${exports} export order${exports === 1 ? "" : "s"} zero rated` : ""}`} />
        <Stat label="Average order" value={money(orders.length ? net / orders.length : 0)} note={`${orders.length.toLocaleString("en-GB")} orders`} />
        <Stat label="Discounts given" value={moneyShort(discounts)} note={net ? `${((discounts / (net + discounts)) * 100).toFixed(1)}% of sales before discounts` : "No sales yet"} />
      </StatStrip>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Net sales by category" text={`${period.title}, excluding VAT`} action={<AdminLinkButton href={`/api/admin/export/sales-by-product?${range}`} variant="small" icon="download">Download</AdminLinkButton>}>
          {cats.length ? (
            <ul className="space-y-3">
              {cats.map((c, i) => (
                <li key={c.slug} className="grid grid-cols-[120px_minmax(0,1fr)_80px_40px] items-center gap-3 text-[13px]/5 sm:grid-cols-[160px_minmax(0,1fr)_90px_44px]">
                  <span className="truncate text-ink">{c.name}</span>
                  <span className="h-2 bg-[#eef1f5]">
                    <span className={`bar-grow block h-full ${i === 0 ? "bg-navy" : "bg-[#9aa6b6]"}`} style={{ width: `${(c.value / catMax) * 100}%`, animationDelay: `${i * 70}ms` }} />
                  </span>
                  <span className="text-right font-medium text-ink tabular-nums">{moneyShort(c.value)}</span>
                  <span className="text-right text-xs text-muted tabular-nums">{Math.round((c.value / catTotal) * 100)}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted">No sales in this period yet.</p>
          )}
        </Card>

        <Card title="Trade and retail" text="Share of net sales">
          <div className="flex h-2 gap-0.5" aria-hidden="true">
            <span className="bg-navy" style={{ flex: trade || 0.0001 }} />
            <span className="bg-[#9aa6b6]" style={{ flex: retail || 0.0001 }} />
          </div>
          <dl className="mt-4 space-y-2 text-[13px]/5">
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-2 text-body">
                <span className="size-1.5 bg-navy" />
                Trade accounts
              </dt>
              <dd className="font-medium text-ink tabular-nums">
                {moneyShort(trade)}, {net ? Math.round((trade / net) * 100) : 0}%
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-2 text-body">
                <span className="size-1.5 bg-[#9aa6b6]" />
                Retail
              </dt>
              <dd className="font-medium text-ink tabular-nums">
                {moneyShort(retail)}, {net ? Math.round((retail / net) * 100) : 0}%
              </dd>
            </div>
          </dl>
          {topTrade.length > 0 && (
            <div className="mt-5 border-t border-[#eef1f5] pt-4">
              <p className="text-[13px] font-medium text-navy">Top trade customers</p>
              <dl className="mt-2 space-y-1.5 text-[13px]/5">
                {topTrade.map(([name, value]) => (
                  <div key={name} className="flex justify-between gap-3">
                    <dt className="truncate text-body">{name}</dt>
                    <dd className="text-ink tabular-nums">{moneyShort(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </Card>
      </div>

      <Card title="Saved reports" text="Download as CSV for Excel or your accountant. Dated reports use the period above." flush>
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[600px]`}>
            <thead>
              <tr>
                <th className={table.th}>Report</th>
                <th className={table.th}>Format</th>
                <th className={table.th}>Covers</th>
                <th className={`${table.th} text-right`}>
                  <span className="sr-only">Download</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {saved.map((r) => (
                <tr key={r.kind} className={table.row}>
                  <td className={table.td}>
                    <span className="flex items-start gap-2.5">
                      <Icon name="chart" size={16} className="mt-0.5 text-navy" />
                      <span>
                        <span className="block font-medium text-ink">{r.name}</span>
                        <span className="block text-xs text-muted">{r.note}</span>
                      </span>
                    </span>
                  </td>
                  <td className={`${table.td} text-body`}>CSV</td>
                  <td className={`${table.td} text-body`}>{r.dated ? period.title : "As of today"}</td>
                  <td className={`${table.td} text-right`}>
                    <a href={`/api/admin/export/${r.kind}${r.dated ? `?${range}` : ""}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">
                      <Icon name="download" size={14} />
                      Download
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}
