import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Reveal from "@/components/motion/Reveal";
import CollectionCard from "@/components/shop/CollectionCard";
import CollectionGrid from "@/components/shop/CollectionGrid";
import CollectionGridSkeleton from "@/components/shop/CollectionGridSkeleton";
import PageHero from "@/components/shop/PageHero";
import PageHeroSkeleton from "@/components/shop/PageHeroSkeleton";
import ShopLayout from "@/components/shop/ShopLayout";
import ShopSidebar from "@/components/shop/ShopSidebar";
import { getCategories, getCategory, getCategoryParams, getFeaturedCollections } from "@/lib/catalog/service";

// Category page (approved design "A&N Category List"): banner, sidebar and
// the collection cards. Every category is fully prerendered. The parts that
// depend on the URL read `params` inside their own <Suspense>, so client
// navigations show the shared shell (sidebar and skeletons) straight away.

type Params = PageProps<"/collections/[category]">["params"];

export async function generateStaticParams() {
  return getCategoryParams();
}

export async function generateMetadata({ params }: PageProps<"/collections/[category]">): Promise<Metadata> {
  const data = await getCategory((await params).category);
  if (!data) return {};
  return {
    title: data.category.name,
    description: data.category.description,
    alternates: { canonical: `/collections/${data.category.slug}` },
  };
}

async function CategoryHero({ params }: { params: Params }) {
  const data = await getCategory((await params).category);
  if (!data) notFound();
  const { category } = data;
  return (
    <PageHero
      title={category.name}
      banner={category.banner}
      overlay={!category.banner.includes("ykk-zips")}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Explore Our Products", href: "/products" },
        { label: category.name },
      ]}
    />
  );
}

async function CategorySidebar({ params, ...lists }: { params: Params } & Pick<Parameters<typeof ShopSidebar>[0], "categories" | "featured">) {
  const data = await getCategory((await params).category);
  return <ShopSidebar {...lists} range={data?.collections ?? []} activeCategory={data?.category.slug} />;
}

async function CategoryCollections({ params }: { params: Params }) {
  const data = await getCategory((await params).category);
  if (!data) return null;
  const { category, collections } = data;
  return (
    <Reveal>
      <CollectionGrid
        title="Select a Category"
        description={category.description}
        collections={collections}
        cards={Object.fromEntries(
          collections.map((c, i) => [c.slug, <CollectionCard key={c.slug} collection={c} eager={i < 3} />]),
        )}
      />
    </Reveal>
  );
}

export default async function CategoryPage({ params }: PageProps<"/collections/[category]">) {
  // Neither list depends on the URL, so the sidebar can sit in the shell
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedCollections()]);

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Suspense fallback={<PageHeroSkeleton />}>
        <CategoryHero params={params} />
      </Suspense>
      <ShopLayout
        sidebar={
          <Suspense fallback={<ShopSidebar categories={categories} featured={featured} range={[]} />}>
            <CategorySidebar params={params} categories={categories} featured={featured} />
          </Suspense>
        }
      >
        <Suspense fallback={<CollectionGridSkeleton />}>
          <CategoryCollections params={params} />
        </Suspense>
      </ShopLayout>
    </main>
  );
}
