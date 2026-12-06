import type { Metadata } from "next";
import { Suspense } from "react";
import QuickOrder from "@/components/portal/QuickOrder";
import { PortalHeader, PortalSkeleton } from "@/components/portal/PortalUI";
import { getQuickOrderProducts } from "@/lib/catalog/service";
import { requireTradePage } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Quick order" };

async function QuickOrderPage() {
  await requireTradePage("/trade/quick-order");
  const suggestions = await getQuickOrderProducts();
  return (
    <>
      <PortalHeader
        title="Quick order"
        text="Type SKUs and quantities, or paste a list. Prices are your trade prices, ex. VAT."
      />
      <div className="mt-8">
        <QuickOrder suggestions={suggestions} />
      </div>
    </>
  );
}

export default function TradeQuickOrderPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <QuickOrderPage />
    </Suspense>
  );
}
