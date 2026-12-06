import Image from "next/image";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { countryName } from "@/lib/geo/countries";
import { formatDate, formatPrice, quantityWithUnit } from "@/lib/format";
import { paymentLabels, type Address, type Order } from "@/lib/store/types";

function AddressBlock({ title, address }: { title: string; address: Address }) {
  return (
    <div>
      <h3 className="text-[13px]/5 font-medium text-navy">{title}</h3>
      <address className="mt-1.5 text-[13px]/5 text-body not-italic">
        {address.name}
        <br />
        {address.company && (
          <>
            {address.company}
            <br />
          </>
        )}
        {address.line1}
        {address.line2 && `, ${address.line2}`}
        <br />
        {address.city} {address.postcode}
        <br />
        {countryName(address.country)}
      </address>
    </div>
  );
}

// What happens next depends on how the order was paid
function nextSteps(order: Order, dispatchCutOff: string, due: string | null): { title: string; text: string }[] {
  const pack = { title: "We pick and pack your order", text: `Stock orders placed by ${dispatchCutOff} on a working day leave the same day.` };
  const ship = { title: "Tracking when it ships", text: "We email the courier's tracking number as soon as the parcel leaves us." };
  switch (order.payment.method) {
    case "bank_transfer":
      return [
        { title: "Pay by bank transfer", text: `Send ${formatPrice(order.total)} using ${order.id} as the payment reference. Our bank details are in your confirmation email.` },
        { title: "We dispatch when it arrives", text: "Transfers usually reach us within one working day. We start packing as soon as yours does." },
        ship,
      ];
    case "account":
      return [
        { title: "Charged to your account", text: due ? `Your invoice is due on ${formatDate(due)}. It's in the trade portal now.` : "Your invoice is in the trade portal now." },
        pack,
        ship,
      ];
    default:
      return [{ title: "Payment received", text: `${paymentLabels[order.payment.method]} payment of ${formatPrice(order.total)}.` }, pack, ship];
  }
}

export default function Confirmation({
  order,
  dispatchCutOff,
  due,
  links,
}: {
  order: Order;
  dispatchCutOff: string;
  due: string | null;
  links: { primary: { label: string; href: string }; secondary?: { label: string; href: string }; register?: string };
}) {
  const steps = nextSteps(order, dispatchCutOff, due);
  const testPayment = order.payment.reference?.startsWith("TEST-");

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14 xl:gap-20">
      <div>
        {/* The one moment on this page: the tick draws in, then the heading rises */}
        <div className="flex items-start gap-5">
          <span className="grid size-14 shrink-0 place-items-center bg-navy text-white" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.2 4.2L19 7" className="tick-draw" pathLength={1} />
            </svg>
          </span>
          <div className="motion-load animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_0.25s_both]">
            <p className="text-[13px]/5 font-medium text-muted tabular-nums">
              Order {order.id} · {formatDate(order.createdAt)}
            </p>
            <h1 className="mt-1 text-[28px]/[1.2] font-light text-navy sm:text-[34px]/[1.2]">
              Thank you, {order.customer.name.split(/\s+/)[0]}. Your order is in.
            </h1>
            <p className="mt-2 text-sm/6 text-body">
              Your confirmation goes to <span className="font-medium text-navy">{order.customer.email}</span>.
            </p>
          </div>
        </div>

        {testPayment && (
          <p className="mt-6 flex items-start gap-2.5 border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px]/5 text-amber-900">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" />
            Test order: no money was taken. Payments connect to the provider before launch.
          </p>
        )}

        <section aria-labelledby="next-title" className="mt-10 border-t border-[#e2e6ec] pt-8">
          <h2 id="next-title" className="text-xl/7 font-light text-navy">
            What happens next
          </h2>
          <ol className="mt-5 space-y-0">
            {steps.map((s, i) => (
              <li
                key={s.title}
                style={{ animationDelay: `${450 + i * 90}ms` }}
                className="motion-load relative grid animate-[rise-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] grid-cols-[28px_1fr] gap-4 pb-6 last:pb-0"
              >
                {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-8 bottom-1 left-[13.5px] w-px bg-[#dde3eb]" />}
                <span
                  aria-hidden="true"
                  className={`relative grid size-7 place-items-center text-xs font-semibold tabular-nums ${
                    i === 0 ? "bg-navy text-white" : "border border-[#c3cedd] bg-white text-navy"
                  }`}
                >
                  {i + 1}
                </span>
                <div className="pt-0.5">
                  <p className="text-sm/6 font-medium text-ink">{s.title}</p>
                  <p className="text-[13px]/5 text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button href={links.primary.href} size="md" arrow>
            {links.primary.label}
          </Button>
          {links.secondary && (
            <Button href={links.secondary.href} variant="secondary" size="md">
              {links.secondary.label}
            </Button>
          )}
          <Button href="/products" variant="outline" size="md">
            Continue shopping
          </Button>
        </div>

        {links.register && (
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border border-[#e2e6ec] bg-[#fafbfc] p-5">
            <div>
              <p className="text-sm/6 font-medium text-navy">Save your details for next time</p>
              <p className="text-[13px]/5 text-muted">An account keeps your orders, invoices and addresses in one place.</p>
            </div>
            <Button href={links.register} variant="secondary" size="sm">
              Create an account
            </Button>
          </div>
        )}
      </div>

      <aside aria-labelledby="receipt-title" className="h-fit border border-[#e2e6ec]">
        <h2 id="receipt-title" className="border-b border-[#e2e6ec] px-5 py-4 text-base/6 font-medium text-navy">
          Order {order.id}
        </h2>
        <ul className="px-5">
          {order.lines.map((line, i) => (
            <li key={`${line.slug}-${i}`} className="flex gap-3.5 border-b border-[#eef1f5] py-4 last:border-b-0">
              <div className="relative size-14 shrink-0 bg-[#f5f5f7]">
                <Image src={line.image.src} alt="" fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px]/5 font-medium text-ink">{line.name}</p>
                <p className="mt-0.5 text-xs text-muted tabular-nums">
                  {quantityWithUnit(line.quantity, line.unit)} × {formatPrice(line.unitPrice)}
                </p>
              </div>
              <p className="text-[13px] font-medium text-ink tabular-nums">{formatPrice(line.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-[#e2e6ec] bg-[#fafbfc] px-5 py-4 text-sm text-body">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatPrice(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between">
              <dt>Discount ({order.coupon})</dt>
              <dd className="tabular-nums">−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd className="tabular-nums">{order.shipping ? formatPrice(order.shipping) : "Free"}</dd>
          </div>
          <div className="flex justify-between">
            <dt>VAT</dt>
            <dd className="tabular-nums">{formatPrice(order.vat)}</dd>
          </div>
          <div className="flex justify-between border-t border-[#e2e6ec] pt-2 text-base font-semibold text-navy">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(order.total)}</dd>
          </div>
        </dl>
        <div className="grid gap-5 border-t border-[#e2e6ec] px-5 py-5">
          <AddressBlock title="Delivery address" address={order.shippingAddress} />
          <div>
            <h3 className="text-[13px]/5 font-medium text-navy">Delivery method</h3>
            <p className="mt-1.5 text-[13px]/5 text-body">{order.shippingMethod}</p>
          </div>
          <div>
            <h3 className="text-[13px]/5 font-medium text-navy">Payment</h3>
            <p className="mt-1.5 text-[13px]/5 text-body">
              {paymentLabels[order.payment.method]}
              {order.poNumber && <span className="block text-muted">PO {order.poNumber}</span>}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
