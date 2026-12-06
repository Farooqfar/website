import type { Metadata } from "next";
import { Suspense } from "react";
import Button from "@/components/ui/Button";
import ProductCard from "@/components/shop/ProductCard";
import { EmptyState, PortalHeader, PortalSkeleton } from "@/components/portal/PortalUI";
import { getProductSummaries } from "@/lib/catalog/service";
import { requireCustomerPage } from "@/lib/server/auth";
import { readSession } from "@/lib/server/session";

export const metadata: Metadata = { title: "Saved products" };

async function Saved() {
  await requireCustomerPage("/account/saved");
  const session = await readSession();
  const products = await getProductSummaries(session?.saved ?? []);
  return (
    <>
      <PortalHeader title="Saved products" text="Products you saved with the heart on their page." />
      <div className="mt-8">
        {products.length === 0 ? (
          <EmptyState icon="heart" title="Nothing saved yet" text="Tap the heart on a product page to keep it here." action={<Button href="/products" size="md">Browse products</Button>} />
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
            {products.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export default function AccountSavedPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Saved />
    </Suspense>
  );
}
