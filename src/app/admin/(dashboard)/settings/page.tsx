import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, NoAccess } from "@/components/admin/AdminUI";
import { StoreSettingsForm } from "@/components/admin/SettingsForms";
import { canChange } from "@/config/admin";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import type { StaffRole } from "@/lib/store/types";

export const metadata: Metadata = { title: "Settings" };

async function Settings() {
  const { staff, allowed } = await requireAdminPage("/admin/settings", "settings");
  if (!allowed) return <NoAccess area="settings" />;
  const data = await readStore();
  const emailsOf = (role: StaffRole) =>
    data.staff
      .filter((s) => s.role === role && s.status !== "invited")
      .map((s) => s.email)
      .join(", ") || "Nobody in this role yet";

  // Where each staff email goes today, from the team and the settings
  const staffTo: Record<string, string> = {
    staffNewOrder: data.settings.ordersEmail,
    staffNewQuote: data.settings.ordersEmail,
    staffTradeApplication: emailsOf("super_admin"),
    staffLowStock: emailsOf("product_manager"),
    staffAiHandover: data.ai.handoverEmail,
    staffDailySummary: emailsOf("super_admin"),
  };

  return (
    <StoreSettingsForm
      settings={data.settings}
      canChange={canChange(staff.role, "settings")}
      announcement={data.content.announcements.find((a) => a.active)?.text ?? null}
      staffTo={staffTo}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Settings />
    </Suspense>
  );
}
