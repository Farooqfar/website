import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton, NoAccess } from "@/components/admin/AdminUI";
import NewProductForm from "@/components/admin/NewProductForm";
import { canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { pictureLibrary } from "@/lib/server/uploads";

export const metadata: Metadata = { title: "Add product" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function NewProduct({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff, allowed } = await requireAdminPage("/admin/products/new", "products");
  if (!allowed) return <NoAccess area="products" />;
  const params = await searchParams;
  const { categories, collections } = await getCatalog();
  const data = await readStore();

  return (
    <NewProductForm
      canChange={canChange(staff.role, "products")}
      categories={categories.map((c) => ({
        slug: c.slug,
        name: c.name,
        hidden: c.hidden,
        collections: collections.filter((x) => x.categorySlug === c.slug).map((x) => ({ slug: x.slug, name: x.listed ? x.name : `${x.name} (not a card)`, hidden: x.hidden })),
      }))}
      library={pictureLibrary()}
      lists={data.priceLists}
      defaults={{ lowStock: data.settings.lowStockDefault }}
      start={{ category: one(params.category), collection: one(params.collection) }}
    />
  );
}

export default function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <NewProduct searchParams={searchParams} />
    </Suspense>
  );
}
