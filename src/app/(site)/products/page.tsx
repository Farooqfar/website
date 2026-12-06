import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/shop/PageHero";
import PriceRange from "@/components/shop/PriceRange";
import PriceRangeFallback from "@/components/shop/PriceRangeFallback";
import ProductBrowser from "@/components/shop/ProductBrowser";
import ProductGridSkeleton from "@/components/shop/ProductGridSkeleton";
import ProductListHydration from "@/components/shop/ProductListHydration";
import ShopLayout from "@/components/shop/ShopLayout";
import ShopSidebar from "@/components/shop/ShopSidebar";
import { getCategories, getFeaturedCollections } from "@/lib/catalog/service";

// Every product, plus search results (?q=) and the "New In" / "Featured"
// views. Same layout as a product list page.

export const metadata: Metadata = {
  title: "All products",
  description: "YKK zips, Coats threads, VELCRO® Brand fasteners, ribbons and colour cards with trade pricing.",
  alternates: { canonical: "/products" },
};

const fixed = {};

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedCollections()]);

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <PageHero
        title="All Products"
        banner="/images/banners/denim-zip.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "All Products" }]}
      />
      <ShopLayout
        sidebar={
          <ShopSidebar categories={categories} featured={featured} range={[]} showOffers>
            <Suspense fallback={<PriceRangeFallback />}>
              <ProductListHydration searchParams={searchParams} fixed={fixed}>
                <PriceRange fixed={fixed} />
              </ProductListHydration>
            </Suspense>
          </ShopSidebar>
        }
      >
        <Suspense fallback={<ProductGridSkeleton />}>
          <ProductListHydration searchParams={searchParams} fixed={fixed}>
            <ProductBrowser fixed={fixed} />
          </ProductListHydration>
        </Suspense>
      </ShopLayout>
    </main>
  );
}
