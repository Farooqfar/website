import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { FormAlert } from "@/components/forms/FormKit";
import { EmptyState, OrderStatusBadge, Panel, PortalHeader, PortalSkeleton, StatCard } from "@/components/portal/PortalUI";
import { requireCustomerPage } from "@/lib/server/auth";
import { isOpen, ordersFor } from "@/lib/server/portal";
import { readSession } from "@/lib/server/session";
import { countryName } from "@/lib/geo/countries";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

async function Overview() {
  const customer = await requireCustomerPage("/account");
  const session = await readSession();
  const orders = await ordersFor(customer);
  const open = orders.filter(isOpen);
  const address = customer.addresses[0];
  const saved = session?.saved.length ?? 0;

  return (
    <>
      <PortalHeader
        title={customer.name}
        text={`${customer.email} · ${customer.type === "trade" ? "Trade account" : "Customer account"}`}
        actions={
          <Button href="/products" size="md" arrow>
            Shop products
          </Button>
        }
      />

      {!customer.emailVerified && (
        <div className="mt-6">
          <FormAlert tone="info">Confirm your email with the link we sent when you signed up, so we can send order updates.</FormAlert>
        </div>
      )}
      {customer.type === "trade" && customer.status === "pending" && (
        <div className="mt-6">
          <FormAlert tone="info">Your trade application is being reviewed. Until it&apos;s approved you order at retail prices.</FormAlert>
        </div>
      )}

      <div className="mt-8 grid gap-px border border-[#e2e6ec] bg-[#e2e6ec] sm:grid-cols-3">
        <StatCard label="Open orders" value={open.length} note={`${orders.length} orders in total`} />
        <StatCard label="Saved products" value={saved} note={<Link href="/account/saved" className="underline underline-offset-2">See your list</Link>} />
        <StatCard
          label="Default address"
          value={<span className="text-lg">{address ? address.city : "None yet"}</span>}
          note={address ? countryName(address.country) : <Link href="/account/details" className="underline underline-offset-2">Add one</Link>}
        />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel
          title="Recent orders"
          action={
            orders.length > 0 && (
              <Link href="/account/orders" className="link-draw text-[13px] font-semibold text-navy">
                All orders
              </Link>
            )
          }
        >
          {orders.length === 0 ? (
            <EmptyState icon="bag" title="No orders yet" text="When you place an order it shows here with its invoice and tracking." action={<Button href="/products" size="md">Start shopping</Button>} />
          ) : (
            <ul>
              {orders.slice(0, 5).map((o) => (
                <li key={o.id} className="border-b border-[#eef1f5] last:border-b-0">
                  <Link href={`/account/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-[#f8fafc] sm:grid-cols-[120px_1fr_auto_auto]">
                    <span className="text-sm font-semibold text-navy">{o.id}</span>
                    <span className="order-3 text-[13px] text-muted tabular-nums sm:order-none">{formatDate(o.createdAt)}</span>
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

        <ul className="grid content-start gap-px border border-[#e2e6ec] bg-[#e2e6ec]">
          {[
            { label: "Track an order", text: "Order number and email", href: "/track-order", icon: "delivery" as const },
            { label: "Made to order", text: "Your length, colour and finish", href: "/made-to-order", icon: "scissors" as const },
            ...(customer.type === "retail"
              ? [{ label: "Buying for a business?", text: "Apply for trade prices", href: "/trade-account", icon: "briefcase" as const }]
              : []),
            { label: "Help", text: "Questions about an order", href: "/contact?topic=order", icon: "question" as const },
          ].map((s) => (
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
    </>
  );
}

export default function AccountOverviewPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Overview />
    </Suspense>
  );
}
