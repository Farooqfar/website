import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHero from "@/components/shop/PageHero";
import PageHeroSkeleton from "@/components/shop/PageHeroSkeleton";
import PriceRange from "@/components/shop/PriceRange";
import PriceRangeFallback from "@/components/shop/PriceRangeFallback";
import ProductBrowser from "@/components/shop/ProductBrowser";
import ProductGridSkeleton from "@/components/shop/ProductGridSkeleton";
import ProductListHydration from "@/components/shop/ProductListHydration";
import ShopLayout from "@/components/shop/ShopLayout";
import ShopSidebar from "@/components/shop/ShopSidebar";
import {
  getCategories,
  getCategory,
  getCollection,
  getCollectionParams,
  getFeaturedCollections,
} from "@/lib/catalog/service";

// Product list page (approved design "A&N Product List"). Everything that
// depends on the URL (the collection from `params`; ?sort, ?page, ?min and
// ?max from `searchParams`) is read inside its own <Suspense>, so client
// navigations show the shared shell straight away and the rest streams in.

type Props = PageProps<"/collections/[category]/[collection]">;
type Params = Props["params"];
type SearchParams = Props["searchParams"];

export async function generateStaticParams() {
  return getCollectionParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, collection } = await params;
  const data = await getCollection(category, collection);
  if (!data) return {};
  return {
    title: data.collection.title,
    description: `${data.collection.title}: ${data.collection.description}. Trade pricing and volume discounts from A&N Trimmings.`,
    alternates: { canonical: `/collections/${category}/${collection}` },
  };
}

async function CollectionHero({ params }: { params: Params }) {
  const { category, collection } = await params;
  const data = await getCollection(category, collection);
  if (!data) notFound();
  return (
    <PageHero
      title={data.collection.title}
      banner={data.collection.banner}
      overlay
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: data.category.name, href: `/collections/${category}` },
        { label: data.collection.title },
      ]}
    />
  );
}

async function CollectionSidebar({
  params,
  searchParams,
  ...lists
}: { params: Params; searchParams: SearchParams } & Pick<Parameters<typeof ShopSidebar>[0], "categories" | "featured">) {
  const { category, collection } = await params;
  const categoryData = await getCategory(category);
  const fixed = { category, collection };
  return (
    <ShopSidebar
      {...lists}
      range={categoryData?.collections ?? []}
      activeCategory={category}
      activeCollection={collection}
      showOffers
    >
      <Suspense fallback={<PriceRangeFallback />}>
        <ProductListHydration searchParams={searchParams} fixed={fixed}>
          <PriceRange fixed={fixed} />
        </ProductListHydration>
      </Suspense>
    </ShopSidebar>
  );
}

async function CollectionProducts({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { category, collection } = await params;
  const fixed = { category, collection };
  return (
    <ProductListHydration searchParams={searchParams} fixed={fixed}>
      <ProductBrowser fixed={fixed} />
    </ProductListHydration>
  );
}

export default async function CollectionPage({ params, searchParams }: Props) {
  // Neither list depends on the URL, so the sidebar can sit in the shell
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedCollections()]);

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Suspense fallback={<PageHeroSkeleton />}>
        <CollectionHero params={params} />
      </Suspense>
      <ShopLayout
        sidebar={
          <Suspense
            fallback={
              <ShopSidebar categories={categories} featured={featured} range={[]} showOffers>
                <PriceRangeFallback />
              </ShopSidebar>
            }
          >
            <CollectionSidebar params={params} searchParams={searchParams} categories={categories} featured={featured} />
          </Suspense>
        }
      >
        <Suspense fallback={<ProductGridSkeleton />}>
          <CollectionProducts params={params} searchParams={searchParams} />
        </Suspense>
      </ShopLayout>
    </main>
  );
}
