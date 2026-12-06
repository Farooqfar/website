import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, NoAccess } from "@/components/admin/AdminUI";
import { PaymentsForm } from "@/components/admin/SettingsForms";
import { canChange } from "@/config/admin";
import { roundMoney } from "@/lib/catalog/pricing";
import { owedByCustomer, requireAdminPage } from "@/lib/server/admin";
import { PAYMENTS_TEST_MODE } from "@/lib/server/checkout";
import { readStore } from "@/lib/server/store";

export const metadata: Metadata = { title: "Payments and VAT" };

async function Payments() {
  const { staff, allowed } = await requireAdminPage("/admin/payments", "settings");
  if (!allowed) return <NoAccess area="payments and VAT" />;
  const data = await readStore();
  const owed = [...owedByCustomer(data).values()];
  const latest = data.orders.reduce<(typeof data.orders)[number] | null>((a, o) => (!a || o.createdAt > a.createdAt ? o : a), null);

  return (
    <PaymentsForm
      settings={data.settings}
      canChange={canChange(staff.role, "settings")}
      testMode={PAYMENTS_TEST_MODE}
      account={{
        onTerms: data.customers.filter((c) => c.type === "trade" && c.status === "active" && c.terms === "30-days").length,
        owed: roundMoney(owed.reduce((s, t) => s + t.owed, 0)),
        overdue: roundMoney(owed.reduce((s, t) => s + t.overdue, 0)),
      }}
      nextInvoice={`${data.settings.invoicePrefix}${data.nextOrder}`}
      previewHref={latest ? `/invoices/${latest.id}` : null}
    />
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Payments />
    </Suspense>
  );
}
