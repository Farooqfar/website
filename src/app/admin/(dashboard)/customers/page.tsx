import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, Empty, NoAccess, PageHeader, Pagination, StatusDot, TabLinks, customerStatusLabels, customerTone, fmtMonthYear, money, moneyShort, table } from "@/components/admin/AdminUI";
import { FilterBar } from "@/components/admin/AdminShell";
import NewCustomerDialog from "@/components/admin/NewCustomerDialog";
import { SelectAllBox, SelectBox, SelectionBar, SelectionProvider } from "@/components/admin/Selection";
import { ADMIN_PAGE_SIZE, canChange } from "@/config/admin";
import { customerTotals, owedByCustomer, requestTime, requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { priceListLabels, type Customer } from "@/lib/store/types";

export const metadata: Metadata = { title: "Customers" };

const DAY = 24 * 60 * 60 * 1000;
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const TABS: { value: string; label: string; test: (c: Customer) => boolean }[] = [
  { value: "", label: "All", test: () => true },
  { value: "retail", label: "Retail", test: (c) => c.type === "retail" },
  { value: "trade", label: "Trade", test: (c) => c.type === "trade" && c.status !== "pending" },
  { value: "pending", label: "Awaiting approval", test: (c) => c.status === "pending" },
  { value: "suspended", label: "Suspended", test: (c) => c.status === "suspended" },
  { value: "rejected", label: "Rejected", test: (c) => c.status === "rejected" },
];
const joined = (iso: string) => (Date.now() - new Date(iso).getTime() < 60 * DAY ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : fmtMonthYear(iso));

async function Customers({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff, allowed } = await requireAdminPage("/admin/customers", "customers");
  if (!allowed) return <NoAccess area="customers" />;
  const params = await searchParams;
  const tab = TABS.find((t) => t.value === one(params.status)) ?? TABS[0];
  const type = one(params.type);
  const list = one(params.list);
  const terms = one(params.terms);
  const q = one(params.q).trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);

  const data = await readStore();
  const totals = customerTotals(data);
  const owed = owedByCustomer(data);
  const now = requestTime();
  const filtered = data.customers
    .filter(
      (c) =>
        (!type || c.type === type) &&
        (!list || (c.status !== "pending" && c.priceList === list)) &&
        (!terms || (c.status !== "pending" && c.terms === terms)) &&
        (!q || c.name.toLowerCase().includes(q) || (c.company ?? "").toLowerCase().includes(q) || c.email.includes(q)),
    )
    .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || (totals.get(b.id)?.spend ?? 0) - (totals.get(a.id)?.spend ?? 0));
  const rows = filtered.filter(tab.test);
  const pageCount = Math.max(1, Math.ceil(rows.length / ADMIN_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const shown = rows.slice((current - 1) * ADMIN_PAGE_SIZE, current * ADMIN_PAGE_SIZE);

  const trade = data.customers.filter((c) => c.type === "trade" && c.status === "active").length;
  const pending = data.customers.filter((c) => c.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const oldest = pending[0] ? Math.floor((now - new Date(pending[0].createdAt).getTime()) / DAY) : 0;

  const href = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (one(v) && k !== "page") next.set(k, one(v));
    for (const [k, v] of Object.entries(changes)) {
      if (v === "" || v === 1) next.delete(k);
      else next.set(k, String(v));
    }
    return `/admin/customers${next.size ? `?${next}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        text={`${data.customers.length.toLocaleString("en-GB")} customers, ${trade} of them trade accounts`}
        actions={
          <>
            <AdminLinkButton href="/api/admin/export/customers" icon="download">
              Export CSV
            </AdminLinkButton>
            {canChange(staff.role, "customers") && <NewCustomerDialog defaultCredit={data.settings.defaultCreditLimit} />}
          </>
        }
      />

      {pending.length > 0 && tab.value !== "pending" && (
        <div className="flex flex-wrap items-center justify-between gap-4 border border-[#e2e6ec] px-5 py-4">
          <div className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-[#c2410c]" />
            <div>
              <p className="text-[13px]/5 font-medium text-navy">
                {pending.length} trade application{pending.length === 1 ? " is" : "s are"} waiting for approval
              </p>
              <p className="text-xs/5 text-muted">
                Approved accounts see trade prices, request quotes and can pay on account. Oldest applied {oldest === 0 ? "today" : `${oldest} day${oldest === 1 ? "" : "s"} ago`}.
              </p>
            </div>
          </div>
          <AdminLinkButton href={href({ status: "pending" })}>Review applications</AdminLinkButton>
        </div>
      )}

      <TabLinks label="Customer groups" tabs={TABS.map((t) => ({ label: t.label, count: filtered.filter(t.test).length, href: href({ status: t.value }), active: t === tab }))} />

      <section aria-label="Customer list" className="border border-[#e2e6ec] bg-white">
        <FilterBar
          search="Search by name, company or email"
          filters={[
            { name: "type", label: "Type", options: [{ value: "", label: "All" }, { value: "trade", label: "Trade" }, { value: "retail", label: "Retail" }] },
            { name: "list", label: "Price list", options: [{ value: "", label: "All lists" }, ...Object.entries(priceListLabels).map(([value, label]) => ({ value, label }))] },
            { name: "terms", label: "Terms", options: [{ value: "", label: "Any" }, { value: "card", label: "Card" }, { value: "30-days", label: "30 days" }] },
          ]}
        />
        {shown.length ? (
          <SelectionProvider ids={shown.map((c) => c.id)}>
            <SelectionBar noun="customer" exportHref="/api/admin/export/customers" />
            <div className={table.wrap}>
              <table className={`${table.table} min-w-[960px]`}>
                <thead>
                  <tr>
                    <th className={`${table.th} w-10`}>
                      <SelectAllBox label="Select all customers on this page" />
                    </th>
                    <th className={table.th}>Customer</th>
                    <th className={table.th}>Type</th>
                    <th className={table.th}>Price list</th>
                    <th className={`${table.th} text-right`}>Orders</th>
                    <th className={`${table.th} text-right`}>Lifetime spend</th>
                    <th className={table.th}>Payment terms</th>
                    <th className={table.th}>Joined</th>
                    <th className={table.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => {
                    const t = totals.get(c.id);
                    const o = owed.get(c.id);
                    const waiting = c.status === "pending";
                    return (
                      <tr key={c.id} className={table.row}>
                        <td className={table.td}>
                          <SelectBox id={c.id} label={`Select ${c.company ?? c.name}`} />
                        </td>
                        <td className={table.td}>
                          <Link href={`/admin/customers/${c.id}`} className="block font-medium text-ink hover:text-navy hover:underline">
                            {c.company ?? c.name}
                          </Link>
                          <span className="block text-xs text-muted">{c.email}</span>
                        </td>
                        <td className={`${table.td} text-body capitalize`}>{c.type}</td>
                        <td className={`${table.td} whitespace-nowrap ${waiting ? "text-muted" : "text-body"}`}>{waiting ? "Not set yet" : priceListLabels[c.priceList]}</td>
                        <td className={`${table.td} ${table.num} text-body`}>{t?.orders ?? 0}</td>
                        <td className={`${table.td} ${table.num} font-medium text-ink`}>{c.type === "retail" ? money(t?.spend ?? 0) : moneyShort(t?.spend ?? 0)}</td>
                        <td className={`${table.td} whitespace-nowrap ${waiting ? "text-muted" : "text-body"}`}>{waiting ? "Not set yet" : c.terms === "30-days" ? "30 days" : "Card"}</td>
                        <td className={`${table.td} whitespace-nowrap text-body`}>{joined(c.createdAt)}</td>
                        <td className={table.td}>
                          <StatusDot tone={customerTone[c.status]}>{customerStatusLabels[c.status]}</StatusDot>
                          {c.status === "suspended" && o?.overdue ? <span className="block pl-3.5 text-[11px] text-muted">Overdue invoice</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SelectionProvider>
        ) : (
          <Empty icon="users" title={q ? `No customers match “${one(params.q)}”` : "No customers here"} text="Try another tab or clear the filters." action={<AdminLinkButton href="/admin/customers">Show every customer</AdminLinkButton>} />
        )}
        {shown.length > 0 && <Pagination page={current} pageCount={pageCount} total={rows.length} noun="customers" pageSize={ADMIN_PAGE_SIZE} hrefFor={(p) => href({ page: p })} />}
      </section>
    </div>
  );
}

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
}
