import { Suspense } from "react";
import { AdminBell, AdminLogo, AdminMobileNav, AdminNav, AdminSearch } from "@/components/admin/AdminShell";
import Icon from "@/components/ui/Icon";
import { navCounts, requestTime } from "@/lib/server/admin";
import { currentStaff } from "@/lib/server/auth";
import { readStore } from "@/lib/server/store";

// The dashboard shell: a fixed sidebar and a top bar around every admin
// page. Each page checks the staff member inside <Suspense> and sends anyone
// signed out to /admin/login.

async function Sidebar() {
  const staff = await currentStaff();
  if (!staff) return null;
  return <AdminNav role={staff.role} name={staff.name} counts={navCounts(await readStore())} />;
}

async function MobileNav() {
  const staff = await currentStaff();
  if (!staff) return null;
  return <AdminMobileNav role={staff.role} name={staff.name} counts={navCounts(await readStore())} />;
}

async function TopbarEnd() {
  const staff = await currentStaff();
  if (!staff) return null;
  const activity = (await readStore()).activity.slice(0, 8);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const unseen = !!activity[0] && requestTime() - new Date(activity[0].at).getTime() < 6 * 60 * 60 * 1000 && activity[0].who !== staff.name;
  return (
    <>
      <p className="hidden text-xs text-muted lg:block">{today}</p>
      <a href="/" target="_blank" rel="noreferrer" className="hidden items-center gap-1 text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy sm:inline-flex">
        View store
        <Icon name="arrowUp" size={12} className="rotate-45" />
      </a>
      <span aria-hidden="true" className="hidden h-5 w-px bg-[#e2e6ec] sm:block" />
      <AdminBell entries={activity} unseen={unseen} />
    </>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-[#e2e6ec] bg-white lg:flex">
        <div className="px-6 pt-5 pb-4">
          <AdminLogo />
        </div>
        <Suspense fallback={<div className="flex-1" />}>
          <Sidebar />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#e2e6ec] bg-white/95 px-5 backdrop-blur lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex items-center gap-3 lg:hidden">
              <Suspense fallback={null}>
                <MobileNav />
              </Suspense>
              <span className="hidden sm:block">
                <AdminLogo />
              </span>
            </div>
            <AdminSearch />
          </div>
          <div className="flex items-center gap-4">
            <Suspense fallback={null}>
              <TopbarEnd />
            </Suspense>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 px-5 pt-8 pb-16 outline-none lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
