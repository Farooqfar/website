import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, NoAccess, PageHeader, StatusDot } from "@/components/admin/AdminUI";
import { NewCategoryButton } from "@/components/admin/CategoryEditors";
import { BannerPreview } from "@/components/admin/ImageField";
import { canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { pictureLibrary } from "@/lib/server/uploads";

export const metadata: Metadata = { title: "Categories" };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

async function Categories() {
  const { staff, allowed } = await requireAdminPage("/admin/categories", "products");
  if (!allowed) return <NoAccess area="categories" />;
  const { categories, collections, products } = await getCatalog();
  const edits = (await readStore()).productEdits;
  const change = canChange(staff.role, "products");
  const live = categories.filter((c) => !c.hidden).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        text={`${plural(categories.length, "category", "categories")} and ${plural(collections.filter((c) => c.listed).length, "sub-category", "sub-categories")}. ${live === categories.length ? "All are" : `${live} are`} on the shop. Each banner shows at the top of its category page`}
        actions={
          <>
            <AdminLinkButton href="/products" icon="eye" external>
              View the shop
            </AdminLinkButton>
            {change && <NewCategoryButton library={pictureLibrary()} />}
          </>
        }
      />

      <ul className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        {categories.map((c) => {
          const subs = collections.filter((x) => x.categorySlug === c.slug && x.listed);
          const count = products.filter((p) => p.categorySlug === c.slug && edits[p.slug]?.status !== "draft").length;
          return (
            <li key={c.slug} className="group border border-[#e2e6ec] bg-white transition-shadow hover:shadow-[0_12px_28px_-18px_rgb(11_42_91/0.35)]">
              <Link href={`/admin/categories/${c.slug}`} className="block">
                <div className="relative isolate aspect-[4.5/1] overflow-hidden bg-navy">
                  <Image src={c.banner} alt="" fill sizes="(min-width: 1024px) 640px, 100vw" className="-z-10 object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
                  <BannerPreview title={c.name} trail={`Home / Explore Our Products / ${c.name}`} overlay={!c.banner.includes("ykk-zips")} />
                </div>
                <div className="flex flex-wrap items-start justify-between gap-3 p-5">
                  <div className="min-w-0">
                    <p className="text-[15px]/6 font-medium text-navy group-hover:underline">{c.name}</p>
                    <p className="mt-0.5 text-xs/5 text-muted">
                      {plural(subs.length, "sub-category", "sub-categories")}, {plural(count, "product", "products")} on sale
                      {c.custom ? ", added in the admin" : ""}
                    </p>
                  </div>
                  <StatusDot tone={c.hidden ? "grey" : "green"}>{c.hidden ? "Hidden" : "Live"}</StatusDot>
                </div>
              </Link>
              {subs.length > 0 && (
                <p className="border-t border-[#eef1f5] px-5 py-3 text-xs/5 text-body">
                  {subs
                    .slice(0, 6)
                    .map((s) => s.name)
                    .join(", ")}
                  {subs.length > 6 ? ` and ${subs.length - 6} more` : ""}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Categories />
    </Suspense>
  );
}
