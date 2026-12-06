import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminSkeleton, Card, NoAccess, PageHeader, StatusDot, ago, fmtDayTime, table } from "@/components/admin/AdminUI";
import { InviteStaffButton, StaffRowActions } from "@/components/admin/StaffControls";
import Icon from "@/components/ui/Icon";
import { type Access, areaLabels, canChange, roleAccess } from "@/config/admin";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { ADMIN_AREAS, type StaffRole, staffRoleLabels } from "@/lib/store/types";

export const metadata: Metadata = { title: "Staff and roles" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const ROLES = Object.keys(staffRoleLabels) as StaffRole[];
const numberWords = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number) => numberWords[n] ?? String(n);

function AccessMark({ access }: { access: Access }) {
  if (access === "change") return <Icon name="check" size={16} className="mx-auto block text-navy" label="Can view and change" />;
  if (access === "view") return <Icon name="eye" size={16} className="mx-auto block text-[#9aa6b6]" label="Can view only" />;
  return (
    <span className="block text-center text-[#c3ccd7]" aria-label="No access">
      –
    </span>
  );
}

async function StaffPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff: me, allowed } = await requireAdminPage("/admin/staff", "staff");
  if (!allowed) return <NoAccess area="staff and roles" />;
  const params = await searchParams;
  const fullLog = one(params.log) === "all";
  const data = await readStore();
  const change = canChange(me.role, "staff");
  const team = [...data.staff].sort((a, b) => (a.status === "invited" ? 1 : 0) - (b.status === "invited" ? 1 : 0) || ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  const rolesInUse = new Set(team.map((s) => s.role)).size;
  const log = data.activity.slice(0, fullLog ? 200 : 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff and roles"
        text={`${count(team.length).replace(/^./, (c) => c.toUpperCase())} staff across ${count(rolesInUse)} role${rolesInUse === 1 ? "" : "s"}. Every change in the admin is logged`}
        actions={change ? <InviteStaffButton /> : undefined}
      />

      <section aria-label="Staff" className="border border-[#e2e6ec] bg-white">
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[820px]`}>
            <thead>
              <tr>
                <th className={table.th}>Name</th>
                <th className={table.th}>Role</th>
                <th className={table.th}>Last active</th>
                <th className={table.th}>Two-step sign-in</th>
                <th className={table.th}>Status</th>
                {change && (
                  <th className={`${table.th} text-right`}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {team.map((s) => {
                const invited = s.status === "invited";
                return (
                  <tr key={s.id} className={table.row}>
                    <td className={table.td}>
                      <span className="block font-medium text-ink">{s.name}</span>
                      <span className="block text-xs text-muted">{s.email}</span>
                    </td>
                    <td className={`${table.td} font-medium whitespace-nowrap text-ink`}>{staffRoleLabels[s.role]}</td>
                    <td className={`${table.td} whitespace-nowrap text-body`}>{s.id === me.id ? "Now" : invited ? "Not signed in yet" : ago(s.lastActiveAt)}</td>
                    <td className={`${table.td} whitespace-nowrap`}>
                      {invited ? (
                        <span className="text-body">Set at first sign-in</span>
                      ) : s.twoStep ? (
                        <span className="inline-flex items-center gap-1.5 text-[#1f7a4d]">
                          <Icon name="check" size={14} />
                          On
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[#b4541a]">
                          <Icon name="warning" size={14} />
                          Off
                        </span>
                      )}
                    </td>
                    <td className={table.td}>{invited ? <StatusDot tone="navy">Invite sent</StatusDot> : <StatusDot tone="green">Active</StatusDot>}</td>
                    {change && (
                      <td className={`${table.td} text-right whitespace-nowrap`}>
                        <StaffRowActions member={{ id: s.id, name: s.name, role: s.role, invited }} self={s.id === me.id} />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[#e2e6ec] px-5 py-3.5 text-xs text-muted">Only a Super admin can invite staff or change roles. Nobody can change their own role, and there is always at least one Super admin.</p>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="What each role can do" text="Roles from the proposal. Ask your developer to change what a role can do" flush>
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[620px]`}>
              <thead>
                <tr>
                  <th className={table.th}>Area</th>
                  {ROLES.map((r) => (
                    <th key={r} className={`${table.th} w-[92px] text-center`}>
                      {staffRoleLabels[r]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ADMIN_AREAS.map((area) => (
                  <tr key={area}>
                    <td className={`${table.td} text-ink`}>{areaLabels[area]}</td>
                    {ROLES.map((r) => (
                      <td key={r} className={table.td}>
                        <AccessMark access={roleAccess[r][area]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[#e2e6ec] px-5 py-3.5 text-xs text-muted">
            <li className="flex items-center gap-1.5">
              <Icon name="check" size={14} className="text-navy" />
              Can view and change
            </li>
            <li className="flex items-center gap-1.5">
              <Icon name="eye" size={14} className="text-[#9aa6b6]" />
              Can view only
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-[#c3ccd7]">–</span>
              No access
            </li>
          </ul>
        </Card>

        <section id="activity" aria-labelledby="activity-title" className="scroll-mt-24 border border-[#e2e6ec] bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="activity-title" className="text-[15px]/6 font-medium text-navy">
                Activity log
              </h2>
              <p className="text-xs/5 text-muted">{fullLog ? `The last ${log.length} changes` : "Latest changes by staff"}</p>
            </div>
            <Link href={fullLog ? "/admin/staff#activity" : "/admin/staff?log=all#activity"} scroll={false} className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">
              {fullLog ? "Show less" : "Full log"}
            </Link>
          </div>
          {log.length ? (
            <ol className={`mt-4 divide-y divide-[#eef1f5] ${fullLog ? "max-h-[640px] overflow-y-auto pr-1" : ""}`}>
              {log.map((a, i) => (
                <li key={`${a.at}-${i}`} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-[13px]/5 text-body">
                    <span className="font-medium text-ink">{a.who}</span> {a.what}
                  </p>
                  <time dateTime={a.at} className="text-xs text-muted">
                    {fmtDayTime(a.at)}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[13px] text-muted">Nothing logged yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default function StaffRoute({ searchParams }: PageProps<"/admin/staff">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <StaffPage searchParams={searchParams} />
    </Suspense>
  );
}
