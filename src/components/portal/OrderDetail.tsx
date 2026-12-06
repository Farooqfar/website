import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { ReorderButton } from "@/components/portal/OrderActions";
import { OrderStatusBadge, PortalHeader } from "@/components/portal/PortalUI";
import { countryName } from "@/lib/geo/countries";
import { formatDate, formatPrice, quantityWithUnit } from "@/lib/format";
import { paymentLabels, type Address, type Order } from "@/lib/store/types";

function AddressBlock({ title, address }: { title: string; address: Address }) {
  return (
    <div>
      <h3 className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">{title}</h3>
      <address className="mt-2 text-sm/6 text-body not-italic">
        {address.name}
        {address.company && <br />}
        {address.company}
        <br />
        {address.line1}
        {address.line2 && (
          <>
            <br />
            {address.line2}
          </>
        )}
        <br />
        {address.city} {address.postcode}
        <br />
        {countryName(address.country)}
      </address>
    </div>
  );
}

// One order: lines, totals, delivery, payment and its timeline, with
// Reorder and the invoice. Used by the customer account and the trade portal.
export default function OrderDetail({ order, back, invoiceHref }: { order: Order; back: { label: string; href: string }; invoiceHref: string }) {
  const timeline = [...order.timeline].reverse();
  return (
    <div>
      <PortalHeader
        back={back}
        title={`Order ${order.id}`}
        text={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="tabular-nums">Placed {formatDate(order.createdAt)}</span>
            {order.poNumber && <span>PO {order.poNumber}</span>}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        actions={
          <>
            <ReorderButton orderId={order.id} />
            <Button href={invoiceHref} variant="outline" size="md">
              <Icon name="document" size={18} />
              Invoice
            </Button>
          </>
        }
      />

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          {/* Lines */}
          <section aria-labelledby="lines-title" className="border border-[#e2e6ec]">
            <h2 id="lines-title" className="border-b border-[#e2e6ec] px-5 py-4 text-base/6 font-medium text-navy">
              {order.lines.length} {order.lines.length === 1 ? "item" : "items"}
            </h2>
            <ul>
              {order.lines.map((line, i) => (
                <li key={`${line.slug}-${i}`} className="flex gap-4 border-b border-[#eef1f5] px-5 py-4 last:border-b-0">
                  <Link href={`/products/${line.slug}`} className="relative size-18 shrink-0 overflow-hidden bg-[#f5f5f7]">
                    <Image src={line.image.src} alt={line.image.alt} fill sizes="72px" className="object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${line.slug}`} className="text-sm/5 font-medium text-ink hover:text-navy hover:underline">
                      {line.name}
                    </Link>
                    <p className="mt-0.5 text-xs/5 text-muted">SKU {line.sku}</p>
                    {line.details.length > 0 && <p className="mt-0.5 text-xs/5 text-muted">{line.details.join(" · ")}</p>}
                    <p className="mt-1 text-[13px]/5 text-body tabular-nums">
                      {quantityWithUnit(line.quantity, line.unit)} × {formatPrice(line.unitPrice)}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-ink tabular-nums">{formatPrice(line.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-[#e2e6ec] bg-[#fafbfc] px-5 py-4 text-sm">
              <div className="flex justify-between text-body">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-body">
                  <dt>Discount{order.coupon ? ` (${order.coupon})` : ""}</dt>
                  <dd className="tabular-nums">−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-body">
                <dt>Delivery</dt>
                <dd className="tabular-nums">{order.shipping ? formatPrice(order.shipping) : "Free"}</dd>
              </div>
              <div className="flex justify-between text-body">
                <dt>VAT</dt>
                <dd className="tabular-nums">{formatPrice(order.vat)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#e2e6ec] pt-2 text-base font-semibold text-navy">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="grid gap-6 border border-[#e2e6ec] p-5 sm:grid-cols-2">
            <AddressBlock title="Delivery address" address={order.shippingAddress} />
            <AddressBlock title="Billing address" address={order.billingAddress} />
          </section>
        </div>

        <aside className="space-y-6">
          <section className="border border-[#e2e6ec] p-5">
            <h2 className="text-base/6 font-medium text-navy">Delivery</h2>
            <p className="mt-2 text-sm/6 text-body">{order.shippingMethod}</p>
            {order.tracking ? (
              <p className="mt-3 flex items-center gap-2 bg-[#f2f4f7] px-3 py-2 text-[13px] text-navy">
                <Icon name="delivery" size={18} />
                {order.tracking.carrier} <span className="font-semibold tabular-nums">{order.tracking.number}</span>
              </p>
            ) : (
              <p className="mt-2 text-[13px]/5 text-muted">Tracking appears here when the order is dispatched.</p>
            )}
          </section>

          <section className="border border-[#e2e6ec] p-5">
            <h2 className="text-base/6 font-medium text-navy">Payment</h2>
            <p className="mt-2 text-sm/6 text-body">{paymentLabels[order.payment.method]}</p>
            <p className="text-[13px]/5 text-muted capitalize">{order.payment.status.replace("_", " ")}</p>
          </section>

          <section className="border border-[#e2e6ec] p-5">
            <h2 className="text-base/6 font-medium text-navy">Timeline</h2>
            <ol className="mt-4 space-y-0">
              {timeline.map((t, i) => (
                <li key={`${t.at}-${i}`} className="relative grid grid-cols-[16px_1fr] gap-3 pb-5 last:pb-0">
                  {i < timeline.length - 1 && <span aria-hidden="true" className="absolute top-3 bottom-0 left-[7px] w-px bg-[#dde3eb]" />}
                  <span
                    aria-hidden="true"
                    className={`relative mt-1 size-[15px] rounded-full border-2 ${i === 0 ? "border-navy bg-navy" : "border-[#c3cedd] bg-white"}`}
                  />
                  <div>
                    <p className="text-sm/5 font-medium text-ink">{t.label}</p>
                    {t.note && <p className="text-[13px]/5 text-muted">{t.note}</p>}
                    <p className="text-xs/5 text-muted tabular-nums">{formatDate(t.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
