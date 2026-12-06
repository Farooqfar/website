import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLinkButton } from "@/components/admin/AdminUI";
import { PrintButton } from "@/components/portal/OrderActions";
import { siteConfig } from "@/config/site";
import { formatDate, formatPrice } from "@/lib/format";
import { zoneFor } from "@/lib/geo/countries";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";

export const instant = false;
export const metadata: Metadata = { title: "Quotation preview" };

// The quotation as the customer receives it. "Print or save as PDF" uses the
// browser's print dialog, like invoices.
// PLACEHOLDER: emailing the PDF to the customer waits for the email service.
async function QuotePdf({ params }: { params: PageProps<"/admin/quote-pdf/[id]">["params"] }) {
  const { id } = await params;
  await requireAdminPage(`/admin/quote-pdf/${id}`, "quotes");
  const data = await readStore();
  const quote = data.quotes.find((q) => q.id === id);
  if (!quote) notFound();
  const account = quote.customer.userId ? data.customers.find((c) => c.id === quote.customer.userId) : undefined;
  const address = account?.addresses[0];
  const lines = quote.lines ?? [];
  const subtotal = Math.round(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0) * 100) / 100;
  const delivery = quote.delivery ?? 0;
  const vat = zoneFor(address?.country ?? "GB") === "uk" ? Math.round((subtotal + delivery) * data.settings.vatRate * 100) / 100 : 0;

  return (
    <main className="min-h-dvh bg-[#f2f4f7] py-10 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-[860px] flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <AdminLinkButton href={`/admin/quotations/${quote.id}`} icon="arrowLeft">
          Back to the quotation
        </AdminLinkButton>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[860px] bg-white p-8 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-12 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-[#e2e6ec] pb-8">
          <div>
            <span className="relative block h-15 w-24 overflow-hidden">
              <Image src="/images/brand/an-logo.png" alt={siteConfig.name} width={105} height={132} className="absolute -top-[37.5px] -left-[5.5px] h-[132px] w-[105px] max-w-none object-cover" />
            </span>
            <p className="mt-3 text-sm/6 text-body">
              {data.settings.legalName}
              <br />
              {siteConfig.contact.office}
              <br />
              {data.settings.storeEmail}
            </p>
          </div>
          <div className="text-right">
            <h1 className="text-[32px]/[1.1] font-light text-navy">Quotation</h1>
            <dl className="mt-3 grid grid-cols-[auto_auto] justify-end gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Quotation</dt>
              <dd className="font-semibold text-ink">{quote.id}</dd>
              <dt className="text-muted">Date</dt>
              <dd className="text-ink tabular-nums">{formatDate(quote.sentAt ?? new Date().toISOString())}</dd>
              {quote.validUntil && (
                <>
                  <dt className="text-muted">Valid until</dt>
                  <dd className="text-ink tabular-nums">{formatDate(`${quote.validUntil}T12:00:00Z`)}</dd>
                </>
              )}
            </dl>
          </div>
        </header>

        <div className="border-b border-[#e2e6ec] py-8">
          <p className="text-[11px] font-semibold tracking-[0.15em] text-muted uppercase">Prepared for</p>
          <p className="mt-2 text-sm/6 text-ink">
            {quote.customer.company && (
              <>
                {quote.customer.company}
                <br />
              </>
            )}
            {quote.customer.name}
            <br />
            {quote.customer.email}
            {address && (
              <>
                <br />
                {address.line1}, {address.city} {address.postcode}
              </>
            )}
          </p>
          {quote.reply && <p className="mt-6 max-w-2xl text-sm/6 whitespace-pre-line text-body">{quote.reply}</p>}
        </div>

        {lines.length ? (
          <table className="mt-8 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-navy text-xs text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">Item</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Quantity</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Unit price</th>
                <th scope="col" className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id} className="border-b border-[#eef1f5] align-top">
                  <td className="py-3 pr-4">
                    <p className="text-ink">{l.name}</p>
                    <p className="text-xs text-muted">{[l.sku, l.detail].filter(Boolean).join(", ")}</p>
                  </td>
                  <td className="py-3 pr-4 text-right text-body tabular-nums">
                    {l.quantity.toLocaleString("en-GB")}
                    {l.unit ? ` ${l.unit}` : ""}
                  </td>
                  <td className="py-3 pr-4 text-right text-body tabular-nums">{formatPrice(l.unitPrice)}</td>
                  <td className="py-3 text-right text-ink tabular-nums">{formatPrice(Math.round(l.unitPrice * l.quantity * 100) / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-8 text-sm text-muted">No priced lines yet.</p>
        )}

        <dl className="mt-6 ml-auto max-w-[300px] space-y-1.5 text-sm">
          <div className="flex justify-between text-body">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between text-body">
            <dt>Delivery</dt>
            <dd className="tabular-nums">{delivery ? formatPrice(delivery) : "Free"}</dd>
          </div>
          <div className="flex justify-between text-body">
            <dt>VAT</dt>
            <dd className="tabular-nums">{formatPrice(vat)}</dd>
          </div>
          <div className="flex justify-between border-t border-navy pt-2 text-base font-semibold text-navy">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(subtotal + delivery + vat)}</dd>
          </div>
        </dl>

        <footer className="mt-10 grid gap-4 border-t border-[#e2e6ec] pt-6 text-[13px]/5 text-muted sm:grid-cols-2">
          <p>
            Dispatch: {quote.dispatch ?? "To be confirmed"}
            <br />
            Payment: {quote.paymentTerms ?? "To be confirmed"}
          </p>
          <p className="sm:text-right">To accept, reply to this quotation or call us quoting {quote.id}.</p>
        </footer>
      </article>
    </main>
  );
}

export default function QuotePdfPage({ params }: PageProps<"/admin/quote-pdf/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto my-10 h-[900px] max-w-[860px] animate-pulse bg-[#f2f4f7]" />}>
      <QuotePdf params={params} />
    </Suspense>
  );
}
