import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { orderStatusLabels, type OrderStatus, type QuoteStatus } from "@/lib/store/types";

// Small building blocks shared by the account and trade portal pages:
// quiet chrome, so the orders and numbers carry the page.

export function PortalLayout({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  return (
    <main id="main" className="flex-1 bg-white">
      <div className="mx-auto grid max-w-site gap-8 px-4 py-8 md:px-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:py-12 xl:px-gutter">
        {nav}
        <div className="min-w-0">{children}</div>
      </div>
    </main>
  );
}

export function PortalHeader({
  title,
  text,
  actions,
  back,
}: {
  title: string;
  text?: ReactNode;
  actions?: ReactNode;
  back?: { label: string; href: string };
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-[#e2e6ec] pb-6">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-navy">
            <Icon name="arrowLeft" size={16} />
            {back.label}
          </Link>
        )}
        <h1 className="text-[28px]/[1.2] font-light text-navy sm:text-[32px]/[1.2]">{title}</h1>
        {text && <div className="mt-1.5 text-sm/6 text-muted">{text}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

const statusTone: Record<OrderStatus, string> = {
  awaiting_payment: "bg-amber-500",
  paid: "bg-emerald-600",
  processing: "bg-[#2c5aa0]",
  on_account: "bg-navy",
  shipped: "bg-[#2c5aa0]",
  delivered: "bg-emerald-600",
  cancelled: "bg-gray-400",
  refunded: "bg-gray-400",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-ink">
      <span aria-hidden="true" className={`size-2 rounded-full ${statusTone[status]}`} />
      {orderStatusLabels[status]}
    </span>
  );
}

const quoteTone: Record<QuoteStatus, string> = {
  new: "bg-amber-500",
  in_review: "bg-[#2c5aa0]",
  sent: "bg-navy",
  accepted: "bg-emerald-600",
  declined: "bg-gray-400",
};

export const quoteStatusText: Record<QuoteStatus, string> = {
  new: "Received",
  in_review: "Being priced",
  sent: "Quote sent",
  accepted: "Accepted",
  declined: "Declined",
};

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-ink">
      <span aria-hidden="true" className={`size-2 rounded-full ${quoteTone[status]}`} />
      {quoteStatusText[status]}
    </span>
  );
}

export function StatCard({ label, value, note, children }: { label: string; value: ReactNode; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="bg-white p-5 sm:p-6">
      <p className="text-[13px]/5 text-muted">{label}</p>
      <p className="mt-2 text-[28px]/[1.1] font-light tracking-[-0.01em] text-navy tabular-nums">{value}</p>
      {note && <p className="mt-1.5 text-xs/5 text-muted">{note}</p>}
      {children}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`border border-[#e2e6ec] ${className}`}>
      <div className="flex items-center justify-between gap-4 border-b border-[#e2e6ec] px-5 py-4">
        <h2 className="text-base/6 font-medium text-navy">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid size-12 place-items-center bg-[#f2f4f7] text-navy">
        <Icon name={icon} size={22} />
      </span>
      <p className="mt-4 text-base/6 font-medium text-navy">{title}</p>
      <p className="mt-1 max-w-sm text-sm/6 text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PortalSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="h-16 animate-pulse bg-surface" />
      <div className="grid gap-px sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse bg-surface" />
        ))}
      </div>
      <div className="h-80 animate-pulse bg-surface" />
    </div>
  );
}
