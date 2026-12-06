import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Icon from "@/components/ui/Icon";
import { EmptyState, PortalHeader, PortalSkeleton, StatCard } from "@/components/portal/PortalUI";
import { requireTradePage } from "@/lib/server/auth";
import { creditUsed, dueDate, invoiceNumber, invoicePrefix, ordersFor } from "@/lib/server/portal";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Invoices" };

async function Invoices() {
  const customer = await requireTradePage("/trade/invoices");
  const [all, prefix] = await Promise.all([ordersFor(customer), invoicePrefix()]);
  const orders = all.filter((o) => o.status !== "cancelled");
  const now = new Date().toISOString();
  const unpaid = orders.filter((o) => o.payment.status === "on_account" && o.status !== "refunded");
  const overdue = unpaid.filter((o) => (dueDate(o) ?? now) < now);

  return (
    <>
      <PortalHeader title="Invoices" text="One invoice per order. Open one to print it or save it as a PDF." />

      <div className="mt-8 grid gap-px border border-[#e2e6ec] bg-[#e2e6ec] sm:grid-cols-3">
        <StatCard label="Unpaid on account" value={formatPrice(creditUsed(orders))} note={`${unpaid.length} ${unpaid.length === 1 ? "invoice" : "invoices"}`} />
        <StatCard label="Overdue" value={overdue.length} note={overdue.length ? "Past the 30-day due date" : "Nothing overdue"} />
        <StatCard label="Invoices" value={orders.length} note="Since the account opened" />
      </div>

      <div className="mt-8">
        {orders.length === 0 ? (
          <EmptyState icon="document" title="No invoices yet" text="Each order you place creates an invoice here." />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e2e6ec] text-xs text-muted">
                  <th scope="col" className="py-3 pr-4 font-medium">Invoice</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Order</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Date</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Due</th>
                  <th scope="col" className="py-3 pr-4 text-right font-medium">Amount</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const due = dueDate(o);
                  const isOverdue = o.payment.status === "on_account" && due !== null && due < now;
                  const status =
                    o.payment.status === "refunded" ? "Refunded" : o.payment.status === "on_account" ? (isOverdue ? "Overdue" : "Unpaid") : "Paid";
                  return (
                    <tr key={o.id} className="group border-b border-[#eef1f5] hover:bg-[#f8fafc]">
                      <td className="py-3.5 pr-4 font-semibold text-navy">{invoiceNumber(o, prefix)}</td>
                      <td className="py-3.5 pr-4">
                        <Link href={`/trade/orders/${o.id}`} className="text-body underline-offset-2 hover:text-navy hover:underline">
                          {o.id}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 text-body tabular-nums">{formatDate(o.createdAt)}</td>
                      <td className="py-3.5 pr-4 text-body tabular-nums">{due ? formatDate(due) : "Paid at checkout"}</td>
                      <td className="py-3.5 pr-4 text-right font-medium text-ink tabular-nums">{formatPrice(o.total)}</td>
                      <td className="py-3.5 pr-4">
                        <span className={`inline-flex items-center gap-2 text-[13px] font-medium ${isOverdue ? "text-red-700" : "text-ink"}`}>
                          <span aria-hidden="true" className={`size-2 rounded-full ${status === "Paid" ? "bg-emerald-600" : isOverdue ? "bg-red-600" : status === "Refunded" ? "bg-gray-400" : "bg-amber-500"}`} />
                          {status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <Link href={`/invoices/${o.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-navy hover:underline">
                          <Icon name="printer" size={16} />
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default function TradeInvoicesPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Invoices />
    </Suspense>
  );
}
