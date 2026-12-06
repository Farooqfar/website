import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, Empty, NoAccess, PageHeader, Pagination, Stat, StatStrip, StatusDot, TabLinks, fmtDay, moneyShort, quoteTone, table } from "@/components/admin/AdminUI";
import { FilterBar } from "@/components/admin/AdminShell";
import NewQuoteDialog from "@/components/admin/NewQuoteDialog";
import { ADMIN_PAGE_SIZE, canChange } from "@/config/admin";
import { requestTime, requireAdminPage, staffName } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { quoteStatusLabels, type Quote } from "@/lib/store/types";

export const metadata: Metadata = { title: "Quotations" };

const DAY = 24 * 60 * 60 * 1000;
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// A sent quotation past its "valid until" date counts as expired
const expired = (q: Quote, now: number) => q.status === "sent" && !!q.validUntil && new Date(`${q.validUntil}T23:59:59`).getTime() < now;
const isOpen = (q: Quote, now: number) => (q.status === "new" || q.status === "in_review" || q.status === "sent") && !expired(q, now);

const TABS: { value: string; label: string; test: (q: Quote, now: number) => boolean }[] = [
  { value: "", label: "All open", test: isOpen },
  { value: "new", label: "New", test: (q) => q.status === "new" },
  { value: "in_review", label: "In review", test: (q) => q.status === "in_review" },
  { value: "sent", label: "Sent", test: (q, now) => q.status === "sent" && !expired(q, now) },
  { value: "accepted", label: "Accepted", test: (q) => q.status === "accepted" },
  { value: "expired", label: "Expired", test: expired },
  { value: "declined", label: "Declined", test: (q) => q.status === "declined" },
  { value: "all", label: "All", test: () => true },
];

const requestOf = (q: Quote) => {
  const first = q.lines?.[0] ?? q.items[0];
  if (!first) return { title: q.message?.slice(0, 60) ?? "No products yet", note: "" };
  const unit = "unit" in first && first.unit ? ` ${first.unit}` : "";
  const count = q.lines?.length || q.items.length;
  return {
    title: `${first.quantity.toLocaleString("en-GB")}${unit} ${first.name}`,
    note: count > 1 ? `${count} products` : "1 product",
  };
};

async function Quotations({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff, allowed } = await requireAdminPage("/admin/quotations", "quotes");
  if (!allowed) return <NoAccess area="quotations" />;
  const params = await searchParams;
  const tab = TABS.find((t) => t.value === one(params.status)) ?? TABS[0];
  const owner = one(params.owner);
  const who = one(params.customer);
  const q = one(params.q).trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);

  const data = await readStore();
  const now = requestTime();
  const filtered = data.quotes
    .filter(
      (x) =>
        (!owner || (owner === "none" ? !x.owner : x.owner === owner)) &&
        (!who || (who === "account" ? !!x.customer.userId : !x.customer.userId)) &&
        (!q ||
          x.id.toLowerCase().includes(q) ||
          x.customer.name.toLowerCase().includes(q) ||
          (x.customer.company ?? "").toLowerCase().includes(q) ||
          x.items.some((i) => i.name.toLowerCase().includes(q)) ||
          (x.lines ?? []).some((l) => l.name.toLowerCase().includes(q))),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const list = filtered.filter((x) => tab.test(x, now));
  const pageCount = Math.max(1, Math.ceil(list.length / ADMIN_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = list.slice((current - 1) * ADMIN_PAGE_SIZE, current * ADMIN_PAGE_SIZE);

  const open = data.quotes.filter((x) => isOpen(x, now));
  const sum = (l: Quote[]) => l.reduce((s, x) => s + (x.value ?? 0), 0);
  const fresh = data.quotes.filter((x) => x.status === "new");
  const review = data.quotes.filter((x) => x.status === "in_review");
  const slow = review.filter((x) => now - new Date(x.createdAt).getTime() > 3 * DAY).length;
  const sent = data.quotes.filter((x) => x.status === "sent" && !expired(x, now));
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const converted = data.quotes.filter((x) => x.orderId && (x.history ?? []).some((h) => h.label.startsWith("Converted") && new Date(h.at) >= monthStart)).length;
  const everSent = data.quotes.filter((x) => x.sentAt).length;
  const won = data.quotes.filter((x) => x.sentAt && (x.status === "accepted" || x.orderId)).length;

  const href = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (one(v) && k !== "page") next.set(k, one(v));
    for (const [k, v] of Object.entries(changes)) {
      if (v === "" || v === 1) next.delete(k);
      else next.set(k, String(v));
    }
    return `/admin/quotations${next.size ? `?${next}` : ""}`;
  };
  const owners = data.staff.filter((s) => s.status !== "invited");
  const customers = data.customers.filter((c) => c.status === "active").map((c) => ({ id: c.id, name: c.name, email: c.email, company: c.company }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quotations"
        text={`${open.length} open request${open.length === 1 ? "" : "s"} worth ${moneyShort(sum(open))}`}
        actions={
          <>
            <AdminLinkButton href="/api/admin/export/quotes" icon="download">
              Export CSV
            </AdminLinkButton>
            {canChange(staff.role, "quotes") && <NewQuoteDialog customers={customers} defaultOpen={one(params.new) === "1"} />}
          </>
        }
      />

      <StatStrip>
        <Stat label="New requests" value={fresh.length} note={fresh.length ? `${fresh.reduce((s, x) => s + x.items.length, 0) === 1 ? "1 product" : `${fresh.reduce((s, x) => s + x.items.length, 0)} products`} to price` : "Nothing new"} />
        <Stat
          label="In review"
          value={review.length}
          tone={slow ? "warn" : "muted"}
          note={
            <>
              {slow > 0 && <span aria-hidden="true" className="size-1.5 bg-[#c2410c]" />}
              {moneyShort(sum(review))}
              {slow ? `, ${slow} waiting over 3 days` : " drafted"}
            </>
          }
        />
        <Stat label="Sent to customer" value={sent.length} note={`${moneyShort(sum(sent))} awaiting reply`} />
        <Stat
          label="Converted this month"
          value={converted}
          tone="up"
          note={
            <>
              <span aria-hidden="true" className="size-1.5 bg-[#1f7a4d]" />
              {everSent ? `${Math.round((won / everSent) * 100)}% of sent quotes became orders` : "No quotes sent yet"}
            </>
          }
        />
      </StatStrip>

      <TabLinks
        label="Quotation status"
        tabs={TABS.map((t) => ({ label: t.label, count: filtered.filter((x) => t.test(x, now)).length, href: href({ status: t.value }), active: t === tab }))}
      />

      <section aria-label="Quotation list" className="border border-[#e2e6ec] bg-white">
        <FilterBar
          search="Search by quote, company or product"
          filters={[
            { name: "owner", label: "Owner", options: [{ value: "", label: "Anyone" }, { value: "none", label: "Unassigned" }, ...owners.map((s) => ({ value: s.id, label: s.name }))] },
            { name: "customer", label: "Customer", options: [{ value: "", label: "Everyone" }, { value: "account", label: "With an account" }, { value: "guest", label: "No account" }] },
          ]}
        />
        {rows.length ? (
          <>
            <div className={table.wrap}>
              <table className={`${table.table} min-w-[900px]`}>
                <thead>
                  <tr>
                    <th className={table.th}>Quote</th>
                    <th className={table.th}>Received</th>
                    <th className={table.th}>Customer</th>
                    <th className={table.th}>Request</th>
                    <th className={`${table.th} text-right`}>Value</th>
                    <th className={table.th}>Status</th>
                    <th className={table.th}>Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x) => {
                    const r = requestOf(x);
                    const late = expired(x, now);
                    return (
                      <tr key={x.id} className={table.row}>
                        <td className={table.td}>
                          <Link href={`/admin/quotations/${x.id}`} className="font-medium text-navy hover:underline">
                            {x.id}
                          </Link>
                        </td>
                        <td className={`${table.td} whitespace-nowrap text-muted`}>{fmtDay(x.createdAt)}</td>
                        <td className={table.td}>
                          <span className="block font-medium text-ink">{x.customer.company ?? x.customer.name}</span>
                          <span className="block text-xs text-muted">{x.customer.company ? x.customer.name : x.customer.email}</span>
                        </td>
                        <td className={`${table.td} max-w-72`}>
                          <span className="block truncate text-ink">{r.title}</span>
                          <span className="block text-xs text-muted">{r.note}</span>
                        </td>
                        <td className={`${table.td} ${table.num} ${x.value ? "font-medium text-ink" : "text-muted"}`}>{x.value ? moneyShort(x.value) : "To price"}</td>
                        <td className={table.td}>
                          {late ? <StatusDot tone="grey">Expired</StatusDot> : <StatusDot tone={quoteTone[x.status]}>{x.orderId ? "Ordered" : quoteStatusLabels[x.status]}</StatusDot>}
                        </td>
                        <td className={`${table.td} whitespace-nowrap ${x.owner ? "text-body" : "text-muted"}`}>{staffName(data, x.owner)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={current} pageCount={pageCount} total={list.length} noun={tab.value === "" ? "open quotations" : "quotations"} pageSize={ADMIN_PAGE_SIZE} hrefFor={(p) => href({ page: p })} />
          </>
        ) : (
          <Empty
            icon="document"
            title={q ? `No quotations match “${one(params.q)}”` : `No ${tab.label.toLowerCase()} quotations`}
            text="Requests from product pages, the contact form, made to order and logo development arrive here."
            action={tab.value !== "all" ? <AdminLinkButton href="/admin/quotations?status=all">Show every quotation</AdminLinkButton> : undefined}
          />
        )}
      </section>
    </div>
  );
}

export default function QuotationsPage({ searchParams }: PageProps<"/admin/quotations">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Quotations searchParams={searchParams} />
    </Suspense>
  );
}
