import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, NoAccess, PageHeader } from "@/components/admin/AdminUI";
import { AgreedPrices, OrderMinimums, PriceLists, TierEditor } from "@/components/admin/PricingEditor";
import { canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import type { PriceList } from "@/lib/store/types";

export const metadata: Metadata = { title: "Pricing" };

async function Pricing() {
  const { staff, allowed } = await requireAdminPage("/admin/pricing", "pricing");
  if (!allowed) return <NoAccess area="pricing" />;
  const data = await readStore();
  const change = canChange(staff.role, "pricing");

  const counts: Record<PriceList, number> = { retail: 0, "trade-standard": 0, "trade-gold": 0 };
  for (const c of data.customers) if (c.status === "active") counts[c.priceList] += 1;
  // Tier prices as the store shows them: an admin edit wins over the catalogue
  const priced = (await getCatalog()).products.map((p) => {
    const e = data.productEdits[p.slug];
    return { slug: p.slug, name: e?.name?.trim() || p.name, unit: p.unit, tiers: e?.tiers?.length ? e.tiers : p.tiers };
  });
  const names = new Map(priced.map((p) => [p.slug, p]));
  const customers = data.customers.filter((c) => c.status === "active").map((c) => ({ id: c.id, name: c.company ?? c.name }));
  const agreed = data.customerPrices.map((p) => {
    const c = data.customers.find((x) => x.id === p.customerId);
    const product = names.get(p.slug);
    return { id: p.id, customerId: p.customerId, customer: c?.company ?? c?.name ?? "Removed customer", slug: p.slug, product: product?.name ?? p.slug, unit: product?.unit ?? "each", price: p.price, validUntil: p.validUntil };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing"
        text="Price lists, quantity tiers and order minimums for retail and trade"
        actions={
          <AdminLinkButton href="/api/admin/export/products" icon="download">
            Export prices
          </AdminLinkButton>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <PriceLists lists={data.priceLists} counts={counts} canChange={change} />
        <OrderMinimums initial={{ minOrderValue: data.settings.minOrderValue, retailMinOrderValue: data.settings.retailMinOrderValue, defaultMoq: data.settings.defaultMoq }} canChange={change} />
      </div>
      <TierEditor products={priced} lists={data.priceLists} canChange={change} />
      <AgreedPrices rows={agreed} customers={customers} products={priced} canChange={change} />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Pricing />
    </Suspense>
  );
}
