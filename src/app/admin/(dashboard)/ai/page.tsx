import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, Card, NoAccess, PageHeader, StatusDot, fmtDay, fmtDayTime, table } from "@/components/admin/AdminUI";
import { AssistantSwitch, BehaviourForm, ReviewButton } from "@/components/admin/AiControls";
import Icon from "@/components/ui/Icon";
import { canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";

export const metadata: Metadata = { title: "AI assistants" };

const reasonTone = (r: string) => (/unhappy/i.test(r) ? "red" : /staff/i.test(r) ? "navy" : "orange");

async function Ai() {
  const { staff, allowed } = await requireAdminPage("/admin/ai", "ai");
  if (!allowed) return <NoAccess area="AI assistants" />;
  const data = await readStore();
  const ai = data.ai;
  const change = canChange(staff.role, "ai");
  const live = ai.assistants.filter((a) => a.live).length;
  const toReview = ai.conversations.filter((c) => !c.reviewed);
  const latestPost = [...data.content.posts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const edits = Object.values(data.productEdits).map((e) => e.updatedAt).filter(Boolean).sort().reverse();

  // What the assistants may answer from: all of it is store data the admin
  // already edits, so it is always current
  const sources = [
    { icon: "box" as const, name: "Product catalogue", note: "Prices, stock and sizes", type: "Store data", items: (await getCatalog()).products.length, synced: edits[0] ?? null },
    { icon: "chat" as const, name: "FAQs", note: "From the Content section", type: "Store content", items: data.content.faqs.filter((f) => f.published).length, synced: null },
    { icon: "notebook" as const, name: "Buying guides and blog", note: "Published posts only", type: "Store content", items: data.content.posts.filter((p) => p.status === "live").length, synced: latestPost?.updatedAt ?? null },
    { icon: "delivery" as const, name: "Delivery rates and times", note: "From Shipping zones", type: "Store settings", items: data.shipping.filter((z) => z.active).length, synced: null },
    { icon: "priceTag" as const, name: "Trade price lists", note: "From Pricing", type: "Store settings", items: data.priceLists.length, synced: null },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="AI assistants" text={`${live === 4 ? "Four" : live} assistant${live === 1 ? "" : "s"} answer customers on the store from your products, FAQs and policies`} />

      <p className="flex items-start gap-2.5 border border-[#e2e6ec] bg-[#fafbfc] px-4 py-3 text-xs/5 text-body">
        <Icon name="info" size={14} className="mt-0.5 shrink-0 text-navy" />
        The assistants connect to the store in the AI phase. Until then the figures here are sample data, and the switches and rules you set are saved for launch.
      </p>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ai.assistants.map((a) => (
          <li key={a.id} className="border border-[#e2e6ec] bg-white p-5">
            <div className="flex items-center justify-between">
              <StatusDot tone={a.live ? "green" : "grey"}>{a.live ? "Live" : "Off"}</StatusDot>
              <AssistantSwitch id={a.id} name={a.name} live={a.live} canChange={change} />
            </div>
            <h2 className="mt-3 text-[15px]/6 font-medium text-navy">{a.name}</h2>
            <p className="text-xs/5 text-muted">{a.description}</p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-[28px]/none font-light text-navy tabular-nums">{a.headline.value.toLocaleString("en-GB")}</span>
              <span className="text-xs text-muted">{a.headline.label}</span>
            </p>
            <dl className="mt-4 space-y-1.5 border-t border-[#eef1f5] pt-3 text-xs/5">
              {a.stats.map((s) => (
                <div key={s.label} className="flex justify-between gap-3">
                  <dt className="text-muted">{s.label}</dt>
                  <dd className="font-medium text-ink tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card title="Knowledge sources" text="What the assistants are allowed to answer from" flush>
            <div className={table.wrap}>
              <table className={`${table.table} min-w-[620px]`}>
                <thead>
                  <tr>
                    <th className={table.th}>Source</th>
                    <th className={table.th}>Type</th>
                    <th className={`${table.th} text-right`}>Items</th>
                    <th className={table.th}>Last change</th>
                    <th className={table.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sources.map((s) => (
                    <tr key={s.name}>
                      <td className={table.td}>
                        <span className="flex items-start gap-2.5">
                          <Icon name={s.icon} size={16} className="mt-0.5 text-navy" />
                          <span>
                            <span className="block font-medium text-ink">{s.name}</span>
                            <span className="block text-xs text-muted">{s.note}</span>
                          </span>
                        </span>
                      </td>
                      <td className={`${table.td} text-body`}>{s.type}</td>
                      <td className={`${table.td} ${table.num} text-body`}>{s.items.toLocaleString("en-GB")}</td>
                      <td className={`${table.td} whitespace-nowrap text-body`}>{s.synced ? fmtDay(s.synced) : "Live"}</td>
                      <td className={table.td}>
                        <StatusDot tone="green">Up to date</StatusDot>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Conversations to review" text="Flagged by the assistants or by unhappy customers" flush>
            {toReview.length ? (
              <div className={table.wrap}>
                <table className={`${table.table} min-w-[620px]`}>
                  <thead>
                    <tr>
                      <th className={table.th}>Conversation</th>
                      <th className={table.th}>Assistant</th>
                      <th className={table.th}>Reason</th>
                      {change && <th className={`${table.th} text-right`}><span className="sr-only">Review</span></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {toReview.map((c) => (
                      <tr key={c.id} className={table.row}>
                        <td className={table.td}>
                          <span className="block font-medium text-ink">{c.question}</span>
                          <span className="block text-xs text-muted">
                            {c.who}, {fmtDayTime(c.at)}
                          </span>
                        </td>
                        <td className={`${table.td} whitespace-nowrap text-body`}>{c.assistant}</td>
                        <td className={table.td}>
                          <StatusDot tone={reasonTone(c.reason)}>{c.reason}</StatusDot>
                        </td>
                        {change && (
                          <td className={`${table.td} text-right`}>
                            <ReviewButton id={c.id} />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="border-t border-[#e2e6ec] px-5 py-6 text-[13px] text-muted">Nothing to review. Flagged conversations appear here.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Behaviour" text="Applies to all four assistants">
            <BehaviourForm
              initial={{ tone: ai.tone, handoverOnRequest: ai.handoverOnRequest, handoverOnProblems: ai.handoverOnProblems, handoverWhenUnsure: ai.handoverWhenUnsure, showTradePrices: ai.showTradePrices, handoverEmail: ai.handoverEmail }}
              canChange={change}
            />
          </Card>
          <Card title="Usage and cost" text={`${new Date().toLocaleDateString("en-GB", { month: "long" })} so far`}>
            <p className="flex items-baseline gap-2">
              <span className="text-[28px]/none font-light text-navy tabular-nums">£{ai.spent}</span>
              <span className="text-xs text-muted">of £{ai.budget} monthly budget</span>
            </p>
            <div className="mt-3 h-1 bg-[#eef1f5]">
              <div className="bar-grow h-full bg-navy" style={{ width: `${Math.min(100, (ai.spent / ai.budget) * 100)}%` }} />
            </div>
            <dl className="mt-4 space-y-2 text-[13px]/5">
              <div className="flex justify-between">
                <dt className="text-muted">Messages</dt>
                <dd className="text-ink tabular-nums">{ai.messages.toLocaleString("en-GB")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Cost per chat</dt>
                <dd className="text-ink tabular-nums">£{(ai.spent / Math.max(1, ai.assistants.reduce((s, a) => s + a.headline.value, 0))).toFixed(2)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Alert at</dt>
                <dd className="text-ink">80% of budget</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AiPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Ai />
    </Suspense>
  );
}
