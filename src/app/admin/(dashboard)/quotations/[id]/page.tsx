import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminSkeleton, ArrowLink, Card, Facts, NoAccess, fmtDayTime, fmtMonthYear, moneyShort } from "@/components/admin/AdminUI";
import QuoteEditor from "@/components/admin/QuoteEditor";
import { canChange, canView } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { zoneFor } from "@/lib/geo/countries";
import { owedByCustomer, requireAdminPage } from "@/lib/server/admin";
import { discountIn, readStore } from "@/lib/server/store";
import { priceListLabels } from "@/lib/store/types";

export const instant = false;
export const metadata: Metadata = { title: "Quotation" };

const sources: Record<string, string> = {
  product: "Sent from a product page",
  contact: "Sent from the contact form",
  "made-to-order": "Made to order request",
  "logo-development": "Logo development request",
  trade: "Sent from the trade store",
  "quick-order": "Sent from quick order",
  admin: "Taken by phone or email",
};


async function QuoteDetail({ params }: { params: PageProps<"/admin/quotations/[id]">["params"] }) {
  const { id } = await params;
  const { staff, allowed } = await requireAdminPage(`/admin/quotations/${id}`, "quotes");
  if (!allowed) return <NoAccess area="quotations" />;
  const data = await readStore();
  const quote = data.quotes.find((q) => q.id === id);
  if (!quote) notFound();

  const account = quote.customer.userId ? data.customers.find((c) => c.id === quote.customer.userId) : undefined;
  const trade = account?.type === "trade" && account.status === "active";
  const owed = account ? owedByCustomer(data).get(account.id) : undefined;
  const past = account ? data.quotes.filter((q) => q.customer.userId === account.id && q.id !== quote.id) : [];
  const country = account?.addresses[0]?.country ?? "GB";

  const request = (
    <Card title="Customer request" text={`${sources[quote.source] ?? "Request"}, ${fmtDayTime(quote.createdAt)}`}>
      {quote.message ? <p className="max-w-2xl text-[13px]/6 whitespace-pre-line text-ink">{quote.message}</p> : <p className="text-[13px] text-muted">No message with this request.</p>}
      {quote.items.length > 0 && (
        <ul className="mt-4 divide-y divide-[#eef1f5] border-y border-[#eef1f5] text-[13px]/5">
          {quote.items.map((item, i) => (
            <li key={`${item.name}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
              <span className="text-ink">{item.name}</span>
              <span className="text-muted tabular-nums">
                {item.quantity.toLocaleString("en-GB")}
                {item.unit ? ` ${item.unit}` : ""}
                {item.notes ? `, ${item.notes}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );

  const customerCard = (
    <Card
      title={quote.customer.company ?? quote.customer.name}
      text={account ? `${account.type === "trade" ? "Trade account" : "Customer"} since ${fmtMonthYear(account.createdAt)}` : "No account yet"}
      action={account && canView(staff.role, "customers") ? <ArrowLink href={`/admin/customers/${account.id}`}>View</ArrowLink> : undefined}
    >
      <Facts
        rows={[
          { label: "Contact", value: quote.customer.name },
          { label: "Email", value: <a href={`mailto:${quote.customer.email}`} className="break-all hover:underline">{quote.customer.email}</a> },
          ...(account
            ? [
                { label: "Price list", value: priceListLabels[account.priceList] },
                ...(account.terms === "30-days" ? [{ label: "Credit limit", value: moneyShort(account.creditLimit) }, { label: "Credit used", value: moneyShort(owed?.owed ?? 0) }] : []),
                { label: "Past quotes", value: `${past.length}, ${past.filter((q) => q.status === "accepted").length} accepted` },
              ]
            : []),
        ]}
      />
      {!account && <p className="mt-4 text-xs/5 text-muted">To convert this quotation to an order, add them as a customer with a delivery address first.</p>}
    </Card>
  );

  const activity = (
    <Card title="Activity">
      <ol className="space-y-3">
        {[...(quote.history ?? [])].reverse().map((h, i) => (
          <li key={`${h.at}-${i}`}>
            <p className="text-[13px]/5 font-medium text-ink">{h.label}</p>
            <p className="text-xs text-muted">{fmtDayTime(h.at)}</p>
          </li>
        ))}
        <li>
          <p className="text-[13px]/5 font-medium text-ink">Request received</p>
          <p className="text-xs text-muted">{fmtDayTime(quote.createdAt)}</p>
        </li>
      </ol>
    </Card>
  );

  return (
    <QuoteEditor
      quote={quote}
      products={(await getCatalog()).products.map((p) => ({ slug: p.slug, name: p.name, sku: p.sku, image: p.image.src, unit: p.unit, tiers: p.tiers }))}
      staff={data.staff.filter((s) => s.status !== "invited").map((s) => ({ id: s.id, name: s.name }))}
      priceList={trade && account ? { name: priceListLabels[account.priceList], discount: discountIn(data, account.priceList) } : null}
      vatRate={data.settings.vatRate}
      chargeVat={zoneFor(country) === "uk"}
      canChange={canChange(staff.role, "quotes")}
      request={request}
      customerCard={customerCard}
      activity={activity}
    />
  );
}

export default function QuotePage({ params }: PageProps<"/admin/quotations/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <QuoteDetail params={params} />
    </Suspense>
  );
}
