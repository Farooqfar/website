import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, ArrowLink, Card, Facts, NoAccess, PageHeader, StatusDot, Thumb, fmtDayTime, fmtMonthYear, money, moneyShort, orderTone, table } from "@/components/admin/AdminUI";
import { OrderActions, OrderNote } from "@/components/admin/OrderActions";
import { canChange, canView } from "@/config/admin";
import { formatDate } from "@/lib/format";
import { countryName } from "@/lib/geo/countries";
import { customerTotals, requireAdminPage } from "@/lib/server/admin";
import { dueDate, invoiceNumber } from "@/lib/server/portal";
import { readStore } from "@/lib/server/store";
import { orderStatusLabels, paymentLabels, priceListLabels } from "@/lib/store/types";

// Private, per-order data: rendered at request time
export const instant = false;

export const metadata: Metadata = { title: "Order" };

const placed = (iso: string) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
  return `${day} at ${time}`;
};

const paymentNotes: Record<string, string> = {
  pending: "Waiting for payment",
  paid: "Paid in full",
  refunded: "Refunded",
  on_account: "On account, 30 days",
};

async function OrderDetail({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const { id } = await params;
  const { staff, allowed } = await requireAdminPage(`/admin/orders/${id}`, "orders");
  if (!allowed) return <NoAccess area="orders" />;
  const data = await readStore();
  const order = data.orders.find((o) => o.id === id);
  if (!order) notFound();

  const account = order.customer.userId ? data.customers.find((c) => c.id === order.customer.userId) : undefined;
  const totals = account ? customerTotals(data).get(account.id) : undefined;
  const units = order.lines.reduce((s, l) => s + l.quantity, 0);
  const refundable = Math.max(0, Math.round((order.total - (order.refunded ?? 0)) * 100) / 100);
  const a = order.shippingAddress;
  const due = dueDate(order);
  const history = [...order.timeline].reverse();
  const tone = (label: string) => (/paid|payment|delivered|refund/i.test(label) ? "bg-[#1f7a4d]" : /dispatch|ship|pick/i.test(label) ? "bg-navy" : /cancel/i.test(label) ? "bg-[#b42318]" : "bg-[#9aa6b6]");

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={{ label: "Orders", href: "/admin/orders" }}
        title={order.id}
        badge={
          <span className="inline-flex h-7 items-center border border-[#d5dbe3] px-2.5">
            <StatusDot tone={orderTone[order.status]}>{orderStatusLabels[order.status]}</StatusDot>
          </span>
        }
        text={`Placed on the ${order.customer.type} store, ${placed(order.createdAt)}${order.poNumber ? `, PO ${order.poNumber}` : ""}`}
        actions={
          <>
            {order.status !== "cancelled" && (
              <AdminLinkButton href={`/invoices/${order.id}`} icon="download" external>
                Download invoice
              </AdminLinkButton>
            )}
            <OrderActions id={order.id} status={order.status} paymentStatus={order.payment.status} refundable={refundable} canChange={canChange(staff.role, "orders")} />
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Card title="Items" text={`${order.lines.length} line${order.lines.length === 1 ? "" : "s"}, ${units.toLocaleString("en-GB")} units`}>
            <div className="relative -mx-5 overflow-x-auto">
              <table className={`${table.table} min-w-[640px]`}>
                <thead>
                  <tr>
                    <th className={table.th}>Product</th>
                    <th className={table.th}>SKU</th>
                    <th className={`${table.th} text-right`}>Quantity</th>
                    <th className={`${table.th} text-right`}>Unit price</th>
                    <th className={`${table.th} text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.lines.map((l, i) => (
                    <tr key={`${l.sku}-${i}`}>
                      <td className={table.td}>
                        <span className="flex items-center gap-3">
                          <Thumb src={l.image.src} />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink">{l.name}</span>
                            {l.details.length > 0 && <span className="line-clamp-2 block max-w-md text-xs text-muted" title={l.details.join(", ")}>{l.details.join(", ")}</span>}
                          </span>
                        </span>
                      </td>
                      <td className={`${table.td} whitespace-nowrap text-muted`}>{l.sku}</td>
                      <td className={`${table.td} ${table.num} text-body`}>{l.quantity.toLocaleString("en-GB")}</td>
                      <td className={`${table.td} ${table.num} whitespace-nowrap`}>
                        <span className="block text-body">{money(l.unitPrice)}</span>
                        <span className="block text-xs text-muted">per {l.unit}</span>
                      </td>
                      <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(l.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-5 ml-auto max-w-72 space-y-2 text-[13px]/5">
              <div className="flex justify-between gap-6">
                <dt className="text-muted">Subtotal</dt>
                <dd className="text-ink tabular-nums">{money(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">Discount{order.coupon ? `, ${order.coupon}` : ""}</dt>
                  <dd className="text-[#1f7a4d] tabular-nums">−{money(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-6">
                <dt className="text-muted">Shipping</dt>
                <dd className="text-ink tabular-nums">{order.shipping ? money(order.shipping) : "Free"}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-muted">VAT at {Math.round(data.settings.vatRate * 100)}%</dt>
                <dd className="text-ink tabular-nums">{money(order.vat)}</dd>
              </div>
              <div className="flex justify-between gap-6 border-t border-[#e2e6ec] pt-3 text-sm">
                <dt className="font-medium text-navy">Total</dt>
                <dd className="font-semibold text-navy tabular-nums">{money(order.total)}</dd>
              </div>
              {order.refunded ? (
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">Refunded</dt>
                  <dd className="text-red-700 tabular-nums">−{money(order.refunded)}</dd>
                </div>
              ) : null}
            </dl>
          </Card>

          <Card title="Order history" text="Every change is logged with the staff member">
            <ol className="divide-y divide-[#eef1f5]">
              {history.map((h, i) => (
                <li key={`${h.at}-${i}`} className="flex gap-3 py-3 first:pt-0">
                  <span aria-hidden="true" className={`mt-1.5 size-1.5 shrink-0 ${tone(h.label)}`} />
                  <div className="min-w-0">
                    <p className="text-[13px]/5 font-medium text-ink">{h.label}</p>
                    <p className="text-xs text-muted">
                      {fmtDayTime(h.at)}
                      {h.note ? `, ${h.note}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {order.notes && (
              <div className="mt-4 border-l-2 border-[#c9d2de] bg-[#fafbfc] px-4 py-3 text-[13px]/5">
                <p className="text-xs text-muted">Note from the customer</p>
                <p className="mt-1 text-ink">{order.notes}</p>
              </div>
            )}
            {order.internalNotes?.length ? (
              <ul className="mt-5 space-y-3">
                {order.internalNotes.map((n, i) => (
                  <li key={`${n.at}-${i}`} className="border border-[#eef1f5] bg-[#fafbfc] px-4 py-3 text-[13px]/5">
                    <p className="text-ink">{n.text}</p>
                    <p className="mt-1 text-xs text-muted">
                      {n.by}, {fmtDayTime(n.at)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
            {canChange(staff.role, "orders") && <OrderNote id={order.id} />}
          </Card>
        </div>

        <div className="space-y-6">
          <Card
            title={order.customer.company ?? order.customer.name}
            text={account ? `${account.type === "trade" ? "Trade account" : "Customer"} since ${fmtMonthYear(account.createdAt)}` : "Guest checkout"}
            action={account && canView(staff.role, "customers") ? <ArrowLink href={`/admin/customers/${account.id}`}>View</ArrowLink> : undefined}
          >
            <Facts
              rows={[
                { label: "Contact", value: order.customer.name },
                { label: "Email", value: <a href={`mailto:${order.customer.email}`} className="break-all hover:underline">{order.customer.email}</a> },
                ...(account
                  ? [
                      { label: "Price list", value: priceListLabels[account.priceList] },
                      { label: "Orders", value: totals?.orders ?? 0 },
                      { label: "Lifetime spend", value: moneyShort(totals?.spend ?? 0) },
                    ]
                  : []),
              ]}
            />
          </Card>

          <Card title="Shipping" text={order.shippingMethod}>
            <address className="text-[13px]/5 text-ink not-italic">
              {a.name}
              <br />
              {a.company && (
                <>
                  {a.company}
                  <br />
                </>
              )}
              {a.line1}
              {a.line2 && `, ${a.line2}`}
              <br />
              {a.city}
              {a.region ? `, ${a.region}` : ""} {a.postcode}
              <br />
              {countryName(a.country)}
            </address>
            {a.phone && <p className="mt-2 text-[13px] text-body">{a.phone}</p>}
            <div className="mt-4">
              <Facts rows={[{ label: "Tracking", value: order.tracking ? `${order.tracking.carrier} ${order.tracking.number}` : "Added when shipped" }]} />
            </div>
          </Card>

          <Card title="Payment" text={paymentNotes[order.payment.status]}>
            <Facts
              rows={[
                { label: "Method", value: paymentLabels[order.payment.method] },
                ...(order.payment.reference ? [{ label: "Reference", value: order.payment.reference }] : []),
                ...(due ? [{ label: "Due", value: formatDate(due) }] : []),
                { label: "Amount", value: money(order.total) },
                { label: "Invoice", value: invoiceNumber(order, data.settings.invoicePrefix || "INV-") },
              ]}
            />
            {order.status !== "cancelled" && (
              <ArrowLink href={`/invoices/${order.id}`} className="mt-4">
                Download invoice PDF
              </ArrowLink>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}
