import type { Metadata } from "next";
import { Suspense } from "react";
import Button from "@/components/ui/Button";
import { EmptyState, PortalHeader, PortalSkeleton, QuoteStatusBadge } from "@/components/portal/PortalUI";
import { requireTradePage } from "@/lib/server/auth";
import { quotesFor } from "@/lib/server/portal";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Quotes" };

const sourceLabel: Record<string, string> = {
  product: "From a product page",
  contact: "Contact form",
  "made-to-order": "Made to order",
  "logo-development": "Logo development",
  trade: "Trade enquiry",
  "quick-order": "Quick order",
};

async function Quotes() {
  const customer = await requireTradePage("/trade/quotes");
  const quotes = await quotesFor(customer);
  return (
    <>
      <PortalHeader
        title="Quotes"
        text="Prices for large quantities and made-to-order work. When a quote is ready our team sends it to you and it shows here."
        actions={
          <Button href="/contact?topic=quote" size="md" arrow>
            Request a quote
          </Button>
        }
      />
      <div className="mt-6">
        {quotes.length === 0 ? (
          <EmptyState icon="clipboard" title="No quotes yet" text="Ask for a price on any product, or send a made-to-order specification." />
        ) : (
          <ul className="space-y-4">
            {quotes.map((q) => (
              <li key={q.id} className="border border-[#e2e6ec]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1f5] px-5 py-4">
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="text-base font-semibold text-navy">{q.id}</span>
                    <span className="text-[13px] text-muted tabular-nums">{formatDate(q.createdAt)}</span>
                    <span className="text-[13px] text-muted">{sourceLabel[q.source] ?? q.source}</span>
                  </div>
                  <div className="flex items-center gap-5">
                    {q.value !== undefined && (
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {formatPrice(q.value)} <span className="text-xs font-normal text-muted">ex. VAT</span>
                      </span>
                    )}
                    <QuoteStatusBadge status={q.status} />
                  </div>
                </div>
                <ul className="px-5 py-3 text-sm">
                  {q.items.map((item, i) => (
                    <li key={i} className="flex justify-between gap-4 py-1.5">
                      <span className="text-body">{item.name}</span>
                      <span className="text-muted tabular-nums">
                        {item.quantity.toLocaleString("en-GB")} {item.unit ?? ""}
                      </span>
                    </li>
                  ))}
                </ul>
                {q.message && <p className="border-t border-[#eef1f5] px-5 py-3 text-[13px]/5 text-muted">&ldquo;{q.message}&rdquo;</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export default function TradeQuotesPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Quotes />
    </Suspense>
  );
}
