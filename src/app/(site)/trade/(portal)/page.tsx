import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { EmptyState, OrderStatusBadge, Panel, PortalHeader, PortalSkeleton, QuoteStatusBadge, StatCard } from "@/components/portal/PortalUI";
import { requireTradePage } from "@/lib/server/auth";
import { creditUsed, isOpen, ordersFor, quotesFor, spentSince } from "@/lib/server/portal";
import { formatDate, formatPrice } from "@/lib/format";
import { priceListLabels } from "@/lib/store/types";

export const metadata: Metadata = { title: "Dashboard" };

const shortcuts: { label: string; text: string; href: string; icon: IconName }[] = [
  { label: "Quick order", text: "Order by SKU or paste a list", href: "/trade/quick-order", icon: "list" },
  { label: "Request a quote", text: "Prices for large quantities", href: "/contact?topic=quote", icon: "clipboard" },
  { label: "Made to order", text: "Your length, colour and finish", href: "/made-to-order", icon: "scissors" },
  { label: "Invoices", text: "Print or save as PDF", href: "/trade/invoices", icon: "document" },
];

async function Dashboard() {
  const customer = await requireTradePage("/trade");
  const orders = await ordersFor(customer);
  const quotes = await quotesFor(customer);
  const used = creditUsed(orders);
  const open = orders.filter(isOpen);
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const activeQuotes = quotes.filter((q) => q.status !== "accepted" && q.status !== "declined");
  const onTerms = customer.terms === "30-days" && customer.creditLimit > 0;
  const share = onTerms ? Math.min(1, used / customer.creditLimit) : 0;

  return (
    <>
      <PortalHeader
        title={customer.company ?? customer.name}
        text={`${priceListLabels[customer.priceList]} prices · ${onTerms ? "30-day terms" : "Card payment at checkout"}`}
        actions={
          <>
            <Button href="/trade/quick-order" size="md" arrow>
              Quick order
            </Button>
            <Button href="/products" variant="outline" size="md">
              Browse products
            </Button>
          </>
        }
      />

      <div className="mt-8 grid gap-px border border-[#e2e6ec] bg-[#e2e6ec] sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open orders" value={open.length} note={`${orders.length} orders in total`} />
        {onTerms ? (
          <StatCard label="On account, unpaid" value={formatPrice(used)} note={`of ${formatPrice(customer.creditLimit)} credit limit`}>
            <div className="mt-3 h-1.5 bg-[#eef1f5]" role="img" aria-label={`${Math.round(share * 100)}% of your credit limit used`}>
              <div className={`h-full ${share > 0.85 ? "bg-amber-500" : "bg-navy"}`} style={{ width: `${share * 100}%` }} />
            </div>
          </StatCard>
        ) : (
          <StatCard label="Payment" value="Card" note="Ask us about 30-day terms" />
        )}
        <StatCard label="Quotes in progress" value={activeQuotes.length} note={`${quotes.length} quotes in total`} />
        <StatCard label={`Spent in ${yearStart.getFullYear()}`} value={formatPrice(spentSince(orders, yearStart))} note="Ex. VAT" />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel
          title="Recent orders"
          action={
            <Link href="/trade/orders" className="link-draw text-[13px] font-semibold text-navy">
              All orders
            </Link>
          }
        >
          {orders.length === 0 ? (
            <EmptyState
              icon="box"
              title="No orders yet"
              text="Your orders, invoices and tracking will show here."
              action={<Button href="/trade/quick-order" size="md">Start a quick order</Button>}
            />
          ) : (
            <ul>
              {orders.slice(0, 5).map((o) => (
                <li key={o.id} className="border-b border-[#eef1f5] last:border-b-0">
                  <Link href={`/trade/orders/${o.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-[#f8fafc] sm:grid-cols-[120px_1fr_auto_auto]">
                    <span className="text-sm font-semibold text-navy">{o.id}</span>
                    <span className="order-3 text-[13px] text-muted tabular-nums sm:order-none">
                      {formatDate(o.createdAt)}
                      {o.poNumber ? ` · PO ${o.poNumber}` : ""}
                    </span>
                    <span className="order-4 sm:order-none">
                      <OrderStatusBadge status={o.status} />
                    </span>
                    <span className="text-right text-sm font-medium text-ink tabular-nums">{formatPrice(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-8">
          <Panel
            title="Quotes"
            action={
              <Link href="/trade/quotes" className="link-draw text-[13px] font-semibold text-navy">
                All quotes
              </Link>
            }
          >
            {quotes.length === 0 ? (
              <p className="px-5 py-6 text-sm/6 text-muted">Quotes you ask for will show here with their status.</p>
            ) : (
              <ul>
                {quotes.slice(0, 3).map((q) => (
                  <li key={q.id} className="border-b border-[#eef1f5] px-5 py-4 last:border-b-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-navy">{q.id}</span>
                      <QuoteStatusBadge status={q.status} />
                    </div>
                    <p className="mt-1 truncate text-[13px] text-muted">{q.items.map((i) => i.name).join(", ")}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <ul className="grid gap-px border border-[#e2e6ec] bg-[#e2e6ec]">
            {shortcuts.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="group flex items-center gap-4 bg-white px-5 py-4 transition-colors hover:bg-[#f8fafc]">
                  <Icon name={s.icon} size={20} className="text-navy" />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-navy">{s.label}</span>
                    <span className="block text-xs text-muted">{s.text}</span>
                  </span>
                  <Icon name="chevronRight" size={16} className="text-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

export default function TradeDashboardPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
