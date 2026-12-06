import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminSkeleton, Card, Empty, Facts, NoAccess, PageHeader, StatusDot, customerStatusLabels, customerTone, fmtDay, fmtMonthYear, money, moneyShort, orderTone, quoteTone, table } from "@/components/admin/AdminUI";
import { AccountStatus, AccountTerms, ApplicationActions } from "@/components/admin/CustomerActions";
import { canChange, canView } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { countryName } from "@/lib/geo/countries";
import { customerTotals, owedByCustomer, requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { orderStatusLabels, quoteStatusLabels } from "@/lib/store/types";

export const instant = false;
export const metadata: Metadata = { title: "Customer" };


async function CustomerDetail({ params }: { params: PageProps<"/admin/customers/[id]">["params"] }) {
  const { id } = await params;
  const { staff, allowed } = await requireAdminPage(`/admin/customers/${id}`, "customers");
  if (!allowed) return <NoAccess area="customers" />;
  const data = await readStore();
  const catalogName = new Map((await getCatalog()).products.map((p) => [p.slug, p.name]));
  const c = data.customers.find((x) => x.id === id);
  if (!c) notFound();

  const name = c.company ?? c.name;
  const totals = customerTotals(data).get(c.id);
  const owed = owedByCustomer(data).get(c.id);
  const orders = data.orders.filter((o) => o.customer.userId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const quotes = data.quotes.filter((q) => q.customer.userId === c.id);
  const agreed = data.customerPrices.filter((p) => p.customerId === c.id);
  const change = canChange(staff.role, "customers");
  const average = totals?.orders ? (totals.spend / totals.orders) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={{ label: "Customers", href: "/admin/customers" }}
        title={name}
        badge={
          <span className="inline-flex h-7 items-center border border-[#d5dbe3] px-2.5">
            <StatusDot tone={customerTone[c.status]}>{customerStatusLabels[c.status]}</StatusDot>
          </span>
        }
        text={`${c.type === "trade" ? "Trade account" : "Retail customer"}${c.businessType ? `, ${c.businessType.toLowerCase()}` : ""}, joined ${fmtMonthYear(c.createdAt)}`}
        actions={
          change ? (
            c.status === "pending" ? (
              <ApplicationActions id={c.id} name={name} defaultCredit={data.settings.defaultCreditLimit} />
            ) : (
              <AccountStatus id={c.id} name={name} status={c.status} />
            )
          ) : undefined
        }
      />

      {c.status === "pending" && (
        <div className="flex items-start gap-3 border border-[#f3d2bd] bg-[#fff8f3] px-5 py-4 text-[13px]/5">
          <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 bg-[#c2410c]" />
          <p className="text-ink">
            Applied for a trade account {fmtDay(c.createdAt)}. Until you approve it they see retail prices. Check the company and VAT number, then approve with a price list.
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          {c.status !== "pending" && (
            <Card title="Account terms" text={c.type === "trade" ? "Their price list and how they pay. Changes apply on their next page." : "Retail customers pay by card at retail prices"}>
              <AccountTerms id={c.id} retail={c.type === "retail"} initial={{ priceList: c.priceList, terms: c.terms, creditLimit: c.creditLimit }} canChange={change} />
            </Card>
          )}

          <Card title="Orders" text={orders.length ? `${orders.length} order${orders.length === 1 ? "" : "s"}, newest first` : undefined} flush>
            {orders.length ? (
              <div className={table.wrap}>
                <table className={`${table.table} min-w-[600px]`}>
                  <thead>
                    <tr>
                      <th className={table.th}>Order</th>
                      <th className={table.th}>Date</th>
                      <th className={`${table.th} text-right`}>Items</th>
                      <th className={`${table.th} text-right`}>Total</th>
                      <th className={table.th}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 10).map((o) => (
                      <tr key={o.id} className={table.row}>
                        <td className={table.td}>
                          {canView(staff.role, "orders") ? (
                            <Link href={`/admin/orders/${o.id}`} className="font-medium text-navy hover:underline">
                              {o.id}
                            </Link>
                          ) : (
                            <span className="font-medium text-navy">{o.id}</span>
                          )}
                        </td>
                        <td className={`${table.td} text-muted`}>{fmtDay(o.createdAt)}</td>
                        <td className={`${table.td} ${table.num} text-body`}>{o.lines.length}</td>
                        <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(o.total)}</td>
                        <td className={table.td}>
                          <StatusDot tone={orderTone[o.status]}>{orderStatusLabels[o.status]}</StatusDot>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty icon="cart" title="No orders yet" />
            )}
          </Card>

          {quotes.length > 0 && (
            <Card title="Quotations" flush>
              <ul className="divide-y divide-[#eef1f5] border-t border-[#e2e6ec]">
                {quotes.map((q) => (
                  <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13px]/5">
                    <Link href={`/admin/quotations/${q.id}`} className="font-medium text-navy hover:underline">
                      {q.id}
                    </Link>
                    <span className="min-w-0 flex-1 truncate text-body">{q.lines?.[0]?.name ?? q.items[0]?.name}</span>
                    <span className="text-ink tabular-nums">{q.value ? moneyShort(q.value) : "To price"}</span>
                    <StatusDot tone={quoteTone[q.status]}>{quoteStatusLabels[q.status]}</StatusDot>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Contact">
            <Facts
              rows={[
                { label: "Name", value: c.name },
                { label: "Email", value: <a href={`mailto:${c.email}`} className="break-all hover:underline">{c.email}</a> },
                ...(c.phone ? [{ label: "Phone", value: c.phone }] : []),
                ...(c.vatNumber ? [{ label: "VAT number", value: c.vatNumber }] : []),
                { label: "Email confirmed", value: c.emailVerified ? "Yes" : "Not yet" },
                { label: "Marketing emails", value: c.marketing ? "Yes" : "No" },
              ]}
            />
          </Card>

          <Card title="Spend">
            <Facts
              rows={[
                { label: "Orders", value: totals?.orders ?? 0 },
                { label: "Lifetime spend", value: money(totals?.spend ?? 0) },
                { label: "Average order", value: money(average) },
                { label: "Last order", value: totals?.last ? fmtDay(totals.last) : "None yet" },
                ...(c.terms === "30-days"
                  ? [
                      { label: "On account", value: `${moneyShort(owed?.owed ?? 0)} of ${moneyShort(c.creditLimit)}` },
                      { label: "Overdue", value: <span className={owed?.overdue ? "text-red-700" : ""}>{moneyShort(owed?.overdue ?? 0)}</span> },
                    ]
                  : []),
              ]}
            />
          </Card>

          <Card title="Addresses">
            {c.addresses.length ? (
              <ul className="space-y-4">
                {c.addresses.map((a, i) => (
                  <li key={i} className="text-[13px]/5 text-ink">
                    {a.company && (
                      <>
                        {a.company}
                        <br />
                      </>
                    )}
                    {a.line1}
                    {a.line2 && `, ${a.line2}`}
                    <br />
                    {a.city} {a.postcode}
                    <br />
                    <span className="text-muted">{countryName(a.country)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-muted">No saved addresses yet.</p>
            )}
          </Card>

          {agreed.length > 0 && (
            <Card title="Agreed prices" text="Override their price list on these products">
              <Facts rows={agreed.map((p) => ({ label: catalogName.get(p.slug) ?? p.slug, value: money(p.price) }))} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <CustomerDetail params={params} />
    </Suspense>
  );
}
