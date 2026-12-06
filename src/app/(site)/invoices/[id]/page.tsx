import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/components/portal/OrderActions";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { currentCustomer, currentStaff } from "@/lib/server/auth";
import { dueDate, invoiceNumber } from "@/lib/server/portal";
import { readStore } from "@/lib/server/store";
import { countryName } from "@/lib/geo/countries";
import { formatDate, formatPrice, quantityWithUnit } from "@/lib/format";
import { paymentLabels, type Address } from "@/lib/store/types";

// A private, per-customer page: it renders at request time, so it opts out
// of the static-shell and instant-navigation checks (nothing here can be
// prerendered for an order id we don't know yet)
export const instant = false;

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

function Party({ title, address, email }: { title: string; address: Address; email?: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold tracking-[0.15em] text-muted uppercase">{title}</p>
      <p className="mt-2 text-sm/6 text-ink">
        {address.company ?? address.name}
        {address.company && (
          <>
            <br />
            {address.name}
          </>
        )}
        <br />
        {address.line1}
        {address.line2 && `, ${address.line2}`}
        <br />
        {address.city} {address.postcode}
        <br />
        {countryName(address.country)}
        {email && (
          <>
            <br />
            {email}
          </>
        )}
      </p>
    </div>
  );
}

// A printable invoice for one order. The customer who placed it, or staff,
// can open it; "Print or save as PDF" uses the browser's print dialog.
// PLACEHOLDER: the seller's registered address, company number and VAT
// number go in the header once the client confirms them.
async function Invoice({ params }: { params: PageProps<"/invoices/[id]">["params"] }) {
  const { id } = await params;
  const [customer, staff] = await Promise.all([currentCustomer(), currentStaff()]);
  if (!customer && !staff) redirect(`/account/login?next=${encodeURIComponent(`/invoices/${id}`)}`);
  const { orders, settings } = await readStore();
  const order = orders.find((o) => o.id === id && (staff || o.customer.userId === customer?.id));
  if (!order) notFound();
  const due = dueDate(order);
  const backHref = staff && !customer ? `/admin/orders/${order.id}` : customer?.type === "trade" ? `/trade/orders/${order.id}` : `/account/orders/${order.id}`;

  return (
    <main id="main" className="flex-1 bg-[#f2f4f7] py-10 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-[860px] flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Button href={backHref} variant="outline" size="md">
          Back to the order
        </Button>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[860px] bg-white p-8 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-12 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-[#e2e6ec] pb-8">
          <div>
            {/* Same crop as the header: the logo file has padding around the mark */}
            <span className="relative block h-15 w-24 overflow-hidden">
              <Image
                src="/images/brand/an-logo.png"
                alt={siteConfig.name}
                width={105}
                height={132}
                className="absolute -top-[37.5px] -left-[5.5px] h-[132px] w-[105px] max-w-none object-cover"
              />
            </span>
            <p className="mt-3 text-sm/6 text-body">
              {settings.legalName}
              <br />
              {siteConfig.contact.office}
              <br />
              {settings.storeEmail}
              {settings.vatNumber && (
                <>
                  <br />
                  VAT {settings.vatNumber}
                </>
              )}
            </p>
          </div>
          <div className="text-right">
            <h1 className="text-[32px]/[1.1] font-light text-navy">Invoice</h1>
            <dl className="mt-3 grid grid-cols-[auto_auto] justify-end gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Invoice</dt>
              <dd className="font-semibold text-ink">{invoiceNumber(order, settings.invoicePrefix || "INV-")}</dd>
              <dt className="text-muted">Order</dt>
              <dd className="text-ink">{order.id}</dd>
              <dt className="text-muted">Date</dt>
              <dd className="text-ink tabular-nums">{formatDate(order.createdAt)}</dd>
              {due && (
                <>
                  <dt className="text-muted">Due</dt>
                  <dd className="text-ink tabular-nums">{formatDate(due)}</dd>
                </>
              )}
              {order.poNumber && (
                <>
                  <dt className="text-muted">PO number</dt>
                  <dd className="text-ink">{order.poNumber}</dd>
                </>
              )}
            </dl>
          </div>
        </header>

        <div className="grid gap-8 border-b border-[#e2e6ec] py-8 sm:grid-cols-2">
          <Party title="Bill to" address={order.billingAddress} email={order.customer.email} />
          <Party title="Deliver to" address={order.shippingAddress} />
        </div>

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
            {order.lines.map((l, i) => (
              <tr key={`${l.sku}-${i}`} className="border-b border-[#eef1f5] align-top">
                <td className="py-3 pr-4">
                  <p className="text-ink">{l.name}</p>
                  <p className="text-xs text-muted">
                    {l.sku}
                    {l.details.length > 0 && ` · ${l.details.join(" · ")}`}
                  </p>
                </td>
                <td className="py-3 pr-4 text-right text-body tabular-nums">{quantityWithUnit(l.quantity, l.unit)}</td>
                <td className="py-3 pr-4 text-right text-body tabular-nums">{formatPrice(l.unitPrice)}</td>
                <td className="py-3 text-right text-ink tabular-nums">{formatPrice(l.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-6 ml-auto max-w-[300px] space-y-1.5 text-sm">
          <div className="flex justify-between text-body">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-body">
              <dt>Discount</dt>
              <dd className="tabular-nums">−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between text-body">
            <dt>Delivery</dt>
            <dd className="tabular-nums">{formatPrice(order.shipping)}</dd>
          </div>
          <div className="flex justify-between text-body">
            <dt>VAT</dt>
            <dd className="tabular-nums">{formatPrice(order.vat)}</dd>
          </div>
          <div className="flex justify-between border-t border-navy pt-2 text-base font-semibold text-navy">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(order.total)}</dd>
          </div>
        </dl>

        <footer className="mt-10 border-t border-[#e2e6ec] pt-6 text-[13px]/5 text-muted">
          <p>
            Payment: {paymentLabels[order.payment.method]}
            {order.payment.status === "paid" && " · Paid with thanks"}
            {order.payment.status === "on_account" && due && ` · Please pay by ${formatDate(due)}, quoting ${invoiceNumber(order, settings.invoicePrefix || "INV-")}`}
            {order.payment.status === "refunded" && " · Refunded"}
          </p>
          {settings.invoiceFooter && <p className="mt-2 whitespace-pre-line">{settings.invoiceFooter}</p>}
        </footer>
      </article>
    </main>
  );
}

export default function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto my-10 h-[900px] max-w-[860px] animate-pulse bg-surface" />}>
      <Invoice params={params} />
    </Suspense>
  );
}
