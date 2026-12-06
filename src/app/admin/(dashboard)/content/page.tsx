import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, ArrowLink, Card, Empty, NoAccess, PageHeader, Pagination, StatusDot, TabLinks, fmtDay, money, table } from "@/components/admin/AdminUI";
import { FilterBar } from "@/components/admin/AdminShell";
import { AddFaqButton, AnnouncementEditor, EditCouponLink, EditFaqLink, EditPostLink, HeroEditor, NewCouponButton, WritePostButton } from "@/components/admin/ContentEditors";
import { ADMIN_PAGE_SIZE, canChange } from "@/config/admin";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import type { Coupon, Post } from "@/lib/store/types";

export const metadata: Metadata = { title: "Content" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const postTone = { live: "green", draft: "grey", scheduled: "navy" } as const;
const postStatus = (p: Post) => (p.status === "scheduled" ? "Scheduled" : p.status === "live" ? "Live" : "Draft");
const couponText = (c: Coupon) => (c.kind === "percent" ? `${c.value}% off` : c.kind === "fixed" ? `${money(c.value)} off` : "Free UK delivery") + (c.minSpend ? ` over ${money(c.minSpend)}` : "");
const audience = { everyone: "Everyone", retail: "Retail shoppers", trade: "Trade accounts", new: "New customers" } as const;
const ended = (c: Coupon) => !!c.endsAt && new Date(c.endsAt).getTime() < Date.now();

function CouponTable({ coupons, change }: { coupons: Coupon[]; change: boolean }) {
  return (
    <div className={table.wrap}>
      <table className={`${table.table} min-w-[640px]`}>
        <thead>
          <tr>
            <th className={table.th}>Code</th>
            <th className={table.th}>Discount</th>
            <th className={table.th}>Who can use it</th>
            <th className={`${table.th} text-right`}>Used</th>
            <th className={table.th}>Ends</th>
            <th className={table.th}>Status</th>
            {change && <th className={`${table.th} text-right`}><span className="sr-only">Edit</span></th>}
          </tr>
        </thead>
        <tbody>
          {coupons.map((c) => (
            <tr key={c.code} className={table.row}>
              <td className={`${table.td} font-semibold tracking-wide text-ink`}>{c.code}</td>
              <td className={`${table.td} text-body`}>{c.description || couponText(c)}</td>
              <td className={`${table.td} text-body`}>{audience[c.audience]}</td>
              <td className={`${table.td} ${table.num} text-body`}>{c.used.toLocaleString("en-GB")}</td>
              <td className={`${table.td} whitespace-nowrap text-body`}>{c.endsAt ? fmtDay(c.endsAt) : "No end"}</td>
              <td className={table.td}>{ended(c) ? <StatusDot tone="grey">Ended</StatusDot> : c.active ? <StatusDot tone="green">Live</StatusDot> : <StatusDot tone="grey">Paused</StatusDot>}</td>
              {change && (
                <td className={`${table.td} text-right`}>
                  <EditCouponLink coupon={c} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff, allowed } = await requireAdminPage("/admin/content", "content");
  if (!allowed) return <NoAccess area="content" />;
  const params = await searchParams;
  const tab = ["pages", "faqs", "coupons"].includes(one(params.tab)) ? one(params.tab) : "posts";
  const data = await readStore();
  const { posts, faqs, announcements, hero } = data.content;
  const change = canChange(staff.role, "content");
  const categories = [...new Set(faqs.map((f) => f.category))];

  const tabs = [
    { label: "Blog and guides", count: posts.length, href: "/admin/content", active: tab === "posts" },
    { label: "Pages", count: 2, href: "/admin/content?tab=pages", active: tab === "pages" },
    { label: "FAQs", count: faqs.length, href: "/admin/content?tab=faqs", active: tab === "faqs" },
    { label: "Coupons", count: data.coupons.length, href: "/admin/content?tab=coupons", active: tab === "coupons" },
  ];

  let body: React.ReactNode = null;
  if (tab === "posts") {
    const type = one(params.type);
    const author = one(params.author);
    const q = one(params.q).trim().toLowerCase();
    const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);
    const list = posts
      .filter((p) => (!type || p.type === type) && (!author || p.author === author) && (!q || p.title.toLowerCase().includes(q) || p.slug.includes(q)))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const pageCount = Math.max(1, Math.ceil(list.length / ADMIN_PAGE_SIZE));
    const current = Math.min(page, pageCount);
    const shown = list.slice((current - 1) * ADMIN_PAGE_SIZE, current * ADMIN_PAGE_SIZE);
    const hrefFor = (p: number) => {
      const next = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) if (one(v) && k !== "page") next.set(k, one(v));
      if (p > 1) next.set("page", String(p));
      return `/admin/content${next.size ? `?${next}` : ""}`;
    };
    const topFaqs = [...faqs].filter((f) => f.published).sort((a, b) => b.views - a.views).slice(0, 5);

    body = (
      <>
        <section aria-label="Posts and guides" className="border border-[#e2e6ec] bg-white">
          <FilterBar
            search="Search posts and guides"
            filters={[
              { name: "type", label: "Type", options: [{ value: "", label: "All" }, { value: "Buying guide", label: "Buying guides" }, { value: "Blog post", label: "Blog posts" }] },
              { name: "author", label: "Author", options: [{ value: "", label: "Anyone" }, ...[...new Set(posts.map((p) => p.author))].map((a) => ({ value: a, label: a }))] },
            ]}
          />
          {shown.length ? (
            <>
              <div className={table.wrap}>
                <table className={`${table.table} min-w-[760px]`}>
                  <thead>
                    <tr>
                      <th className={table.th}>Title</th>
                      <th className={table.th}>Type</th>
                      <th className={table.th}>Author</th>
                      <th className={table.th}>Status</th>
                      <th className={table.th}>Updated</th>
                      {change && <th className={`${table.th} text-right`}><span className="sr-only">Edit</span></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((p) => (
                      <tr key={p.id} className={table.row}>
                        <td className={table.td}>
                          {p.status === "live" ? (
                            <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className="block font-medium text-ink hover:text-navy hover:underline">
                              {p.title}
                            </a>
                          ) : (
                            <span className="block font-medium text-ink">{p.title}</span>
                          )}
                          <span className="block text-xs text-muted">/{p.slug}</span>
                        </td>
                        <td className={`${table.td} whitespace-nowrap text-body`}>{p.type}</td>
                        <td className={`${table.td} whitespace-nowrap text-body`}>{p.author}</td>
                        <td className={table.td}>
                          <StatusDot tone={postTone[p.status]}>{postStatus(p)}</StatusDot>
                        </td>
                        <td className={`${table.td} whitespace-nowrap text-body`}>{fmtDay(p.updatedAt)}</td>
                        {change && (
                          <td className={`${table.td} text-right`}>
                            <EditPostLink post={p} />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={current} pageCount={pageCount} total={list.length} noun="posts and guides" pageSize={ADMIN_PAGE_SIZE} hrefFor={hrefFor} />
            </>
          ) : (
            <Empty icon="document" title="No posts match" text="Try another type or author." />
          )}
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card title="Coupons" text="Codes customers enter at checkout" flush action={<ArrowLink href="/admin/content?tab=coupons">All coupons</ArrowLink>}>
            <CouponTable coupons={data.coupons.slice(0, 5)} change={change} />
          </Card>
          <Card title="Most viewed FAQs" text="The AI assistants answer from these too" action={<ArrowLink href="/admin/content?tab=faqs">All</ArrowLink>}>
            <ul className="divide-y divide-[#eef1f5]">
              {topFaqs.map((f) => (
                <li key={f.id} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0">
                  <span className="text-[13px]/5 text-ink">{f.question}</span>
                  <span className="shrink-0 text-xs text-muted tabular-nums">{f.views.toLocaleString("en-GB")} views</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </>
    );
  } else if (tab === "pages") {
    body = (
      <div className="grid items-start gap-6">
        <Card title="Announcement bar" text="Rotating messages above the header on every page">
          <AnnouncementEditor items={announcements} barOn={data.settings.announcementBar} canChange={change} />
        </Card>
        <Card title="Homepage hero" text="The headline and the introduction under it. Lines 1 and 2 share the top row (line 2 in bold); line 3 sits on the second row" action={<ArrowLink href="/">View homepage</ArrowLink>}>
          <HeroEditor hero={hero} canChange={change} />
        </Card>
      </div>
    );
  } else if (tab === "faqs") {
    body = (
      <Card title="Questions" text="Grouped by category on the FAQs page" flush action={change ? <AddFaqButton categories={categories} /> : <ArrowLink href="/faqs">View FAQs page</ArrowLink>}>
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[680px]`}>
            <thead>
              <tr>
                <th className={table.th}>Question</th>
                <th className={table.th}>Category</th>
                <th className={`${table.th} text-right`}>Views</th>
                <th className={table.th}>Status</th>
                {change && <th className={`${table.th} text-right`}><span className="sr-only">Edit</span></th>}
              </tr>
            </thead>
            <tbody>
              {faqs.map((f) => (
                <tr key={f.id} className={table.row}>
                  <td className={table.td}>
                    <span className="block font-medium text-ink">{f.question}</span>
                    <span className="line-clamp-1 block max-w-xl text-xs text-muted">{f.answer}</span>
                  </td>
                  <td className={`${table.td} text-body`}>{f.category}</td>
                  <td className={`${table.td} ${table.num} text-body`}>{f.views.toLocaleString("en-GB")}</td>
                  <td className={table.td}>{f.published ? <StatusDot tone="green">Published</StatusDot> : <StatusDot tone="grey">Hidden</StatusDot>}</td>
                  {change && (
                    <td className={`${table.td} text-right`}>
                      <EditFaqLink faq={f} categories={categories} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  } else {
    body = (
      <Card title="Coupons" text="Codes customers enter at checkout. A paused or ended code stops working at once." flush>
        <CouponTable coupons={data.coupons} change={change} />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content"
        text="Blog posts, buying guides, pages, FAQs and coupons on the store"
        actions={
          change ? (
            <>
              <NewCouponButton />
              <WritePostButton />
            </>
          ) : undefined
        }
      />
      <TabLinks label="Content type" tabs={tabs} />
      {body}
    </div>
  );
}

export default function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
