"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import Icon from "@/components/ui/Icon";
import type { CheckoutQuote } from "@/lib/checkout/types";
import { formatPrice, quantityWithUnit } from "@/lib/format";
import type { Basket } from "@/lib/session/types";

function Row({ label, value, note, strong }: { label: string; value: string; note?: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "text-base font-semibold text-navy" : "text-body"}`}>
      <dt>
        {label}
        {note && <span className="block text-xs font-normal text-muted">{note}</span>}
      </dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}

// The basket with the server's totals: subtotal at the shopper's price list,
// the discount code, delivery for the chosen country and rate, VAT (or a
// zero-rated export) and the total they'll pay. On phones it folds into a
// bar above the form; from lg it sits beside the form and follows it.
export default function OrderSummary({
  basket,
  quote,
  updating,
  priceNote,
  coupon,
}: {
  basket: Basket;
  quote: CheckoutQuote | undefined;
  updating: boolean;
  priceNote?: string;
  coupon: {
    applied: string | undefined;
    onApply: (code: string) => void;
    onRemove: () => void;
  };
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const total = quote?.total ?? basket.total;

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = draft.trim().toUpperCase();
    if (code) coupon.onApply(code);
  }

  const couponError = coupon.applied && quote?.couponError ? quote.couponError : undefined;
  const freeShare = quote?.freeDelivery ? Math.min(1, (quote.freeDelivery.over - quote.freeDelivery.remaining) / quote.freeDelivery.over) : 0;

  return (
    <aside aria-labelledby="summary-title">
      {/* Phone: a bar that opens the summary */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="order-summary"
        className="flex w-full items-center justify-between border border-[#e2e6ec] bg-[#fafbfc] px-4 py-3.5 text-sm font-medium text-navy lg:hidden"
      >
        <span className="flex items-center gap-2">
          <Icon name="bag" size={18} />
          {open ? "Hide" : "Show"} order summary
          <Icon name="chevronDown" size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </span>
        <span className="font-semibold tabular-nums">{formatPrice(total)}</span>
      </button>

      <div id="order-summary" className={`${open ? "block animate-[search-pop_0.3s_ease-out]" : "hidden"} border border-t-0 border-[#e2e6ec] lg:block lg:border-t`}>
        <div className="flex items-baseline justify-between border-b border-[#e2e6ec] px-5 py-4">
          <h2 id="summary-title" className="text-base/6 font-medium text-navy">
            Order summary
          </h2>
          <span className="text-xs text-muted tabular-nums">
            {basket.lines.length} {basket.lines.length === 1 ? "item" : "items"}
          </span>
        </div>

        <ul className="max-h-[min(42vh,360px)] overflow-y-auto overscroll-contain px-5" data-lenis-prevent>
          {basket.lines.map((line) => (
            <li key={line.id} className="flex gap-3.5 border-b border-[#eef1f5] py-4 last:border-b-0">
              <div className="relative size-16 shrink-0 bg-[#f5f5f7]">
                <Image src={line.image.src} alt="" fill sizes="64px" className="object-cover" />
                <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-navy px-1 text-[10px] font-semibold text-white tabular-nums">
                  {line.quantity > 999 ? "999+" : line.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px]/5 font-medium text-ink">{line.name}</p>
                {line.details.length > 0 && <p className="mt-0.5 line-clamp-2 text-xs/4 text-muted">{line.details.join(" · ")}</p>}
                <p className="mt-1 text-xs text-muted tabular-nums">
                  {quantityWithUnit(line.quantity, line.unit)} × {formatPrice(line.unitPrice)}
                </p>
              </div>
              <p className="text-[13px] font-medium text-ink tabular-nums">{formatPrice(line.lineTotal)}</p>
            </li>
          ))}
        </ul>

        {/* Discount code */}
        <div className="border-t border-[#e2e6ec] px-5 py-4">
          {quote?.coupon ? (
            <div className="flex animate-[search-pop_0.35s_ease-out] items-start justify-between gap-3 bg-[#f2f6fb] px-3.5 py-3 text-[13px]/5">
              <span className="flex items-start gap-2.5 text-navy">
                <Icon name="ticket" size={18} className="mt-px shrink-0" />
                <span>
                  <span className="font-semibold">{quote.coupon.code}</span>
                  <span className="block text-muted">{quote.coupon.description}</span>
                </span>
              </span>
              <button type="button" onClick={coupon.onRemove} className="font-medium text-muted hover:text-navy hover:underline">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={apply} noValidate>
              <label htmlFor="coupon" className="mb-1.5 block text-[13px]/5 font-medium text-navy">
                Discount code
              </label>
              <div className="flex gap-2">
                <input
                  id="coupon"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={couponError ? true : undefined}
                  aria-describedby={couponError ? "coupon-error" : undefined}
                  className="block h-11 w-full min-w-0 border border-line-strong bg-white px-3.5 text-sm text-ink uppercase transition-[border-color,box-shadow] duration-200 placeholder:text-muted/80 placeholder:normal-case hover:border-[#9aa6b6] focus:border-navy focus:shadow-[0_0_0_3px_rgb(11_42_91/0.12)] focus:outline-none aria-invalid:border-red-600"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="h-11 shrink-0 border border-navy px-4 text-sm font-semibold text-navy transition-colors hover:bg-navy hover:text-white disabled:border-line-strong disabled:text-muted disabled:hover:bg-transparent"
                >
                  Apply
                </button>
              </div>
              {couponError && (
                <p id="coupon-error" className="mt-1.5 flex items-start gap-1.5 text-xs/5 text-red-700">
                  <Icon name="danger" size={14} className="mt-0.5 shrink-0" />
                  {couponError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Totals */}
        <dl
          aria-busy={updating}
          className={`space-y-2.5 border-t border-[#e2e6ec] bg-[#fafbfc] px-5 py-5 text-sm transition-opacity duration-200 ${updating ? "opacity-60" : ""}`}
        >
          <Row label="Subtotal" note={priceNote ?? "Ex. VAT"} value={formatPrice(quote?.subtotal ?? basket.subtotal)} />
          {quote && quote.discount > 0 && <Row label={`Discount (${quote.coupon?.code})`} value={`−${formatPrice(quote.discount)}`} />}
          {quote ? (
            <Row
              label="Delivery"
              note={quote.rates.find((r) => r.id === quote.rateId)?.label}
              value={quote.deliverable ? (quote.shipping ? formatPrice(quote.shipping) : "Free") : "—"}
            />
          ) : (
            <Row label="Delivery" value="Choose a country" />
          )}
          {quote && (
            <Row
              label={quote.zeroRated ? "VAT" : `VAT (${Math.round(quote.vatRate * 100)}%)`}
              note={quote.zeroRated ? `Zero-rated export to ${quote.countryName}` : undefined}
              value={formatPrice(quote.vat)}
            />
          )}
          <div className="border-t border-[#e2e6ec] pt-3">
            <Row label="Total" value={formatPrice(total)} strong />
          </div>
          {quote?.zeroRated && (
            <p className="text-xs/5 text-muted">Import duties and local taxes, if any, are charged by the courier on delivery.</p>
          )}
        </dl>

        {quote?.freeDelivery && quote.freeDelivery.remaining > 0 && (
          <div className="border-t border-[#e2e6ec] px-5 py-4">
            <p className="text-[13px]/5 text-navy">
              Add <span className="font-semibold tabular-nums">{formatPrice(quote.freeDelivery.remaining)}</span> ex. VAT for free{" "}
              {quote.rates.find((r) => r.id === "standard")?.label ?? "standard"} delivery
            </p>
            <div className="mt-2 h-1 bg-[#e8edf3]" role="img" aria-label={`${Math.round(freeShare * 100)}% of the way to free delivery`}>
              <div className="h-full bg-navy transition-[width] duration-500" style={{ width: `${freeShare * 100}%` }} />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
