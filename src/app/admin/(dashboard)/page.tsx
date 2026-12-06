import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  AdminLinkButton,
  AdminSkeleton,
  ArrowLink,
  Card,
  PageHeader,
  Stat,
  StatStrip,
  StatusDot,
  Thumb,
  Trend,
  fmtDay,
  money,
  moneyShort,
  orderTone,
  table,
} from "@/components/admin/AdminUI";
import { ApplicationActions } from "@/components/admin/CustomerActions";
import RevenueChart from "@/components/admin/RevenueChart";
import { canView } from "@/config/admin";
import { productIn } from "@/lib/catalog/source";
import { monthlyRevenue, periodSummary, requestTime, requireAdminPage, topProducts } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { orderStatusLabels, quoteStatusLabels, type QuoteStatus } from "@/lib/store/types";

export const metadata: Metadata = { title: "Overview" };

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "12 months" },
];
const DAY = 24 * 60 * 60 * 1000;
const longDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

async function Overview({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { staff } = await requireAdminPage("/admin");
  const params = await searchParams;
  const range = RANGES.find((r) => r.value === params.range)?.value ?? "30";
  const days = Number(range);
  const data = await readStore();
  const period = periodSummary(data, days);
  const now = requestTime();
  const since = now - days * DAY;
  const role = staff.role;

  const openQuotes = data.quotes.filter((q) => q.status === "new" || q.status === "in_review" || q.status === "sent");
  const quotesNow = data.quotes.filter((q) => new Date(q.createdAt).getTime() >= since).length;
  const quotesBefore = data.quotes.filter((q) => {
    const t = new Date(q.createdAt).getTime();
    return t >= since - days * DAY && t < since;
  }).length;
  const trade = data.customers.filter((c) => c.type === "trade" && c.status === "active");
  const pending = data.customers.filter((c) => c.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const months = monthlyRevenue(data);
  const yearTrade = months.reduce((s, m) => s + m.trade, 0);
  const yearRetail = months.reduce((s, m) => s + m.retail, 0);
  const recent = [...data.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const top = topProducts(data, days);

  const stages: { status: QuoteStatus; label: string }[] = [
    { status: "new", label: "New requests" },
    { status: "in_review", label: "In review" },
    { status: "sent", label: "Sent to customer" },
    { status: "accepted", label: "Accepted, now orders" },
  ];
  const stageRows = stages.map((s) => {
    const list = data.quotes.filter((q) => q.status === s.status);
    return { ...s, count: list.length, value: list.reduce((sum, q) => sum + (q.value ?? 0), 0) };
  });
  const maxStage = Math.max(1, ...stageRows.map((s) => s.count));
  const waiting = data.quotes
    .filter((q) => q.status === "new" || q.status === "in_review")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(0, 2);

  const models = data.models;
  const liveModels = models.filter((m) => m.status === "live").length;
  const reviewModels = models.filter((m) => m.status === "review" || m.status === "too_large").length;
  const heroModel = models.find((m) => m.status === "live");
  const heroImage = heroModel ? productIn(data, heroModel.slug)?.image : undefined;
  const ai = data.ai;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        text={`${longDate(new Date(since))} to ${longDate(new Date(now))}, compared with the ${days === 365 ? "12 months" : `${days} days`} before`}
        actions={
          <>
            <nav aria-label="Period" className="flex border border-[#d5dbe3]">
              {RANGES.map((r) => (
                <Link
                  key={r.value}
                  href={r.value === "30" ? "/admin" : `/admin?range=${r.value}`}
                  scroll={false}
                  aria-current={r.value === range ? "page" : undefined}
                  className={`flex h-10 items-center border-r border-[#d5dbe3] px-3.5 text-[13px] last:border-r-0 transition-colors ${
                    r.value === range ? "bg-[#f2f4f7] font-medium text-navy" : "text-body hover:text-navy"
                  }`}
                >
                  {r.label}
                </Link>
              ))}
            </nav>
            {canView(role, "reports") && (
              <AdminLinkButton href={`/api/admin/export/orders?from=${new Date(since).toISOString().slice(0, 10)}`} icon="download" variant="primary">
                Export report
              </AdminLinkButton>
            )}
          </>
        }
      />

      <StatStrip>
        <Stat label="Revenue" value={moneyShort(period.revenue)} note={<Trend value={period.revenueChange} suffix={`vs previous ${days === 365 ? "year" : `${days} days`}`} />} />
        <Stat label="Orders" value={period.orders.toLocaleString("en-GB")} note={<Trend value={period.ordersChange} suffix={`vs previous ${days === 365 ? "year" : `${days} days`}`} />} />
        <Stat
          label="Open quotations"
          value={openQuotes.length}
          tone={quotesNow >= quotesBefore ? "up" : "muted"}
          note={
            <>
              <span>{quotesNow >= quotesBefore ? `${quotesNow - quotesBefore} more` : `${quotesBefore - quotesNow} fewer`}</span>
              <span className="text-muted">vs previous {days === 365 ? "year" : `${days} days`}</span>
            </>
          }
        />
        <Stat
          label="Trade accounts"
          value={trade.length}
          tone={pending.length ? "warn" : "muted"}
          note={pending.length ? <><span aria-hidden="true" className="size-1.5 bg-[#c2410c]" />{pending.length} awaiting approval</> : "No applications waiting"}
        />
      </StatStrip>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title="Revenue by customer type"
          text="Last 12 months, excluding VAT"
          action={canView(role, "reports") ? <ArrowLink href="/admin/reports">Open sales report</ArrowLink> : undefined}
        >
          <div className="mb-4 flex flex-wrap gap-x-10 gap-y-2">
            <div>
              <p className="text-2xl font-light text-navy tabular-nums">{moneyShort(yearTrade + yearRetail)}</p>
              <p className="text-xs text-muted">Total</p>
            </div>
            <div>
              <p className="text-2xl font-light text-navy tabular-nums">{moneyShort(yearTrade)}</p>
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-1.5 bg-navy" />
                Trade accounts
              </p>
            </div>
            <div>
              <p className="text-2xl font-light text-[#9aa6b6] tabular-nums">{moneyShort(yearRetail)}</p>
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-1.5 bg-[#9aa6b6]" />
                Retail
              </p>
            </div>
          </div>
          <RevenueChart months={months} />
        </Card>

        <Card
          title="Quotation pipeline"
          text={`${openQuotes.length} open, ${moneyShort(openQuotes.reduce((s, q) => s + (q.value ?? 0), 0))} quoted`}
        >
          <ul className="space-y-4">
            {stageRows.map((s, i) => (
              <li key={s.status}>
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="text-ink">{s.label}</span>
                  <span className="flex items-baseline gap-3 tabular-nums">
                    <span className="text-xs text-muted">{s.value ? moneyShort(s.value) : "To price"}</span>
                    <span className="font-semibold text-navy">{s.count}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-0.5 bg-[#eef1f5]">
                  <div
                    className={`bar-grow h-full ${s.status === "accepted" ? "bg-[#1f7a4d]" : "bg-navy"}`}
                    style={{ width: `${(s.count / maxStage) * 100}%`, animationDelay: `${i * 90}ms` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {waiting.length > 0 && (
            <div className="mt-6">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">Waiting longest</p>
              <ul className="mt-2 space-y-2.5">
                {waiting.map((q) => {
                  const age = Math.floor((now - new Date(q.createdAt).getTime()) / DAY);
                  return (
                    <li key={q.id} className="flex items-baseline justify-between gap-3 text-[13px]/5">
                      <Link href={`/admin/quotations/${q.id}`} className="min-w-0 hover:underline">
                        <span className="font-medium text-navy">{q.id}</span> <span className="text-ink">{q.customer.company ?? q.customer.name}</span>
                        <span className="block truncate text-xs text-muted">{q.items[0]?.name ?? q.lines?.[0]?.name ?? quoteStatusLabels[q.status]}</span>
                      </Link>
                      <span className={`shrink-0 text-xs ${age >= 3 ? "text-[#c2410c]" : "text-muted"}`}>{age === 0 ? "Today" : `${age} day${age === 1 ? "" : "s"}`}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {canView(role, "quotes") && <ArrowLink href="/admin/quotations" className="mt-5">Open quotations</ArrowLink>}
        </Card>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Recent orders" text="Newest first, trade and retail" flush action={canView(role, "orders") ? <ArrowLink href="/admin/orders">All orders</ArrowLink> : undefined}>
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th className={table.th}>Order</th>
                  <th className={table.th}>Customer</th>
                  <th className={table.th}>Type</th>
                  <th className={`${table.th} text-right`}>Items</th>
                  <th className={`${table.th} text-right`}>Total</th>
                  <th className={table.th}>Status</th>
                  <th className={`${table.th} text-right`}>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className={table.row}>
                    <td className={table.td}>
                      <Link href={`/admin/orders/${o.id}`} className="font-medium text-navy hover:underline">
                        {o.id}
                      </Link>
                    </td>
                    <td className={`${table.td} text-ink`}>{o.customer.company ?? o.customer.name}</td>
                    <td className={`${table.td} text-muted capitalize`}>{o.customer.type}</td>
                    <td className={`${table.td} ${table.num} text-muted`}>{o.lines.length}</td>
                    <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(o.total)}</td>
                    <td className={table.td}>
                      <StatusDot tone={orderTone[o.status]}>{orderStatusLabels[o.status]}</StatusDot>
                    </td>
                    <td className={`${table.td} ${table.num} text-muted`}>{fmtDay(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card
          title="Trade accounts to approve"
          text={pending.length ? `${pending.length} waiting, oldest ${Math.floor((now - new Date(pending[0].createdAt).getTime()) / DAY)} days` : "Nothing waiting"}
        >
          {pending.length === 0 ? (
            <p className="text-[13px] text-muted">New applications appear here for approval.</p>
          ) : (
            <ul className="-mt-1 divide-y divide-[#eef1f5]">
              {pending.slice(0, 5).map((c) => {
                const age = Math.floor((now - new Date(c.createdAt).getTime()) / DAY);
                const city = c.addresses[0]?.city;
                return (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                    <Link href={`/admin/customers/${c.id}`} className="min-w-0 hover:underline">
                      <span className="block truncate text-[13px]/5 font-medium text-navy">{c.company ?? c.name}</span>
                      <span className="block text-xs text-muted">
                        {city ? `${city}, ` : ""}
                        {age === 0 ? "today" : `${age} day${age === 1 ? "" : "s"} ago`}
                      </span>
                    </Link>
                    {canView(role, "customers") && role !== "product_manager" && (
                      <ApplicationActions id={c.id} name={c.company ?? c.name} defaultCredit={data.settings.defaultCreditLimit} compact />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {pending.length > 0 && canView(role, "customers") && (
            <ArrowLink href="/admin/customers?status=pending" className="mt-3">
              Review all {pending.length} applications
            </ArrowLink>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        <Card title="Top products" text={`By units sold, last ${days === 365 ? "12 months" : `${days} days`}`} action={canView(role, "products") ? <ArrowLink href="/admin/products">All products</ArrowLink> : undefined}>
          {top.length === 0 ? (
            <p className="text-[13px] text-muted">No sales in this period.</p>
          ) : (
            <ul className="space-y-3.5">
              {top.map((p) => (
                <li key={p.slug} className="flex items-center gap-3">
                  <Thumb src={p.image} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px]/5 font-medium text-ink">{p.name}</p>
                    <p className="text-xs text-muted capitalize">{p.unit}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-[13px]/5 font-medium text-ink">{p.quantity.toLocaleString("en-GB")}</p>
                    <p className="text-xs text-muted">{moneyShort(p.net)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="3D models" text={`${liveModels} of ${models.length} published on the store`} action={canView(role, "products") ? <ArrowLink href="/admin/models">Manage</ArrowLink> : undefined}>
          {heroImage && (
            <div className="relative aspect-[16/9] overflow-hidden bg-[#f5f5f7]">
              <Image src={heroImage.src} alt="" fill sizes="340px" className="object-cover" />
            </div>
          )}
          <div className="mt-4 flex h-1 gap-0.5" aria-hidden="true">
            <span className="bg-navy" style={{ flex: liveModels }} />
            <span className="bg-[#9aa6b6]" style={{ flex: reviewModels }} />
            <span className="bg-[#dfe3e8]" style={{ flex: Math.max(0, models.length - liveModels - reviewModels) }} />
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 bg-navy" />{liveModels} published</span>
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 bg-[#9aa6b6]" />{reviewModels} in review</span>
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-1.5 bg-[#dfe3e8]" />{models.length - liveModels - reviewModels} to upload</span>
          </p>
        </Card>

        <Card title="AI assistants" text="Conversations, last 30 days" action={canView(role, "ai") ? <ArrowLink href="/admin/ai">Manage</ArrowLink> : undefined}>
          <ul className="divide-y divide-[#eef1f5]">
            {ai.assistants.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0">
                <span>
                  <span className="block text-[13px]/5 font-medium text-ink">{a.name}</span>
                  <span className="text-xs text-muted">{a.live ? a.stats[1]?.label + ": " + a.stats[1]?.value : "Switched off"}</span>
                </span>
                <span className="text-[15px] font-semibold text-navy tabular-nums">{a.headline.value.toLocaleString("en-GB")}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-[#eef1f5] pt-3">
            <p className="flex items-baseline justify-between text-[13px]">
              <span className="text-ink">Usage this month</span>
              <span className="tabular-nums">
                <span className="font-semibold text-navy">£{ai.spent}</span> <span className="text-xs text-muted">of £{ai.budget} budget</span>
              </span>
            </p>
            <div className="mt-2 h-1 bg-[#eef1f5]">
              <div className="bar-grow h-full bg-navy" style={{ width: `${Math.min(100, (ai.spent / ai.budget) * 100)}%` }} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function OverviewPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}
