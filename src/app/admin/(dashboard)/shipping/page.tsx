import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, NoAccess } from "@/components/admin/AdminUI";
import { ShippingForm } from "@/components/admin/SettingsForms";
import { canChange } from "@/config/admin";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";

export const metadata: Metadata = { title: "Shipping zones" };

const DAY = 86_400_000;

async function Shipping() {
  const { staff, allowed } = await requireAdminPage("/admin/shipping", "settings");
  if (!allowed) return <NoAccess area="shipping zones" />;
  const data = await readStore();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const orders30: Record<string, number> = {};
  for (const o of data.orders) {
    if (now.getTime() - new Date(o.createdAt).getTime() <= 30 * DAY) orders30[o.zone] = (orders30[o.zone] ?? 0) + 1;
  }
  const dispatched = data.orders.flatMap((o) => o.timeline.filter((t) => t.label === "Dispatched").map((t) => new Date(t.at).getTime()));

  return (
    <ShippingForm
      zones={data.shipping}
      dispatchCutOff={data.settings.dispatchCutOff}
      canChange={canChange(staff.role, "settings")}
      orders30={orders30}
      dispatch={{
        toShip: data.orders.filter((o) => o.status === "paid" || o.status === "processing" || o.status === "on_account").length,
        shippedToday: dispatched.filter((t) => t >= today).length,
        shippedMonth: dispatched.filter((t) => t >= month).length,
      }}
    />
  );
}

export default function ShippingPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Shipping />
    </Suspense>
  );
}
