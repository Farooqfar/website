import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminSkeleton, Card, Empty, NoAccess, StatusDot, Thumb, fmtDay, table } from "@/components/admin/AdminUI";
import { CategoryForm, CollectionDialog } from "@/components/admin/CategoryEditors";
import { canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { pictureLibrary } from "@/lib/server/uploads";

export const instant = false;
export const metadata: Metadata = { title: "Edit category" };

async function CategoryEdit({ params }: { params: PageProps<"/admin/categories/[slug]">["params"] }) {
  const { slug } = await params;
  const { staff, allowed } = await requireAdminPage(`/admin/categories/${slug}`, "products");
  if (!allowed) return <NoAccess area="categories" />;
  const { categories, collections, products } = await getCatalog();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const data = await readStore();
  const entry = data.catalog?.categories[slug];
  const change = canChange(staff.role, "products");
  const library = pictureLibrary();
  const subs = collections.filter((c) => c.categorySlug === slug);
  const productCount = (collection: string) => products.filter((p) => p.collectionSlug === collection).length;
  const categoryOptions = categories.map((c) => ({ value: c.slug, label: c.name }));

  return (
    <div className="space-y-6">
      <CategoryForm
        key={entry?.updatedAt ?? "catalogue"}
        canChange={change}
        library={library}
        category={{
          slug,
          name: category.name,
          description: category.description,
          banner: category.banner,
          hidden: category.hidden,
          custom: category.custom,
          collections: subs.length,
          products: products.filter((p) => p.categorySlug === slug).length,
          updated: entry ? `last edited ${fmtDay(entry.updatedAt)} by ${entry.updatedBy}` : null,
        }}
      />

      <Card
        title="Sub-categories"
        text="Cards on the category page, each with its own product list"
        flush
        action={
          change ? (
            <CollectionDialog
              trigger="add"
              categories={categoryOptions}
              library={library}
              collection={{ categorySlug: slug, name: "", description: "", image: "", banner: null, hidden: false, custom: true, products: 0 }}
            />
          ) : undefined
        }
      >
        {subs.length ? (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[720px]`}>
              <thead>
                <tr>
                  <th className={table.th}>Sub-category</th>
                  <th className={`${table.th} text-right`}>Products</th>
                  <th className={table.th}>Banner</th>
                  <th className={table.th}>Status</th>
                  {change && (
                    <th className={`${table.th} text-right`}>
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {subs.map((c) => {
                  const own = data.catalog?.collections[c.slug];
                  return (
                    <tr key={c.slug} className={table.row}>
                      <td className={table.td}>
                        <span className="flex items-center gap-3">
                          <Thumb src={c.image.src} />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink">{c.name}</span>
                            <span className="block max-w-96 truncate text-xs text-muted">{c.description}</span>
                          </span>
                        </span>
                      </td>
                      <td className={`${table.td} ${table.num} text-body`}>
                        <Link href={`/admin/products?category=${slug}`} className="hover:text-navy hover:underline">
                          {productCount(c.slug)}
                        </Link>
                      </td>
                      <td className={`${table.td} text-body`}>{c.banner !== category.banner ? "Its own" : "The category's"}</td>
                      <td className={table.td}>
                        {c.hidden ? <StatusDot tone="grey">Hidden</StatusDot> : c.listed ? <StatusDot tone="green">Live</StatusDot> : <StatusDot tone="navy">Products only</StatusDot>}
                      </td>
                      {change && (
                        <td className={`${table.td} text-right whitespace-nowrap`}>
                          <CollectionDialog
                            trigger="edit"
                            categories={categoryOptions}
                            library={library}
                            collection={{
                              slug: c.slug,
                              categorySlug: c.categorySlug,
                              name: c.name,
                              description: c.description,
                              image: c.image.src,
                              banner: own ? own.banner : null,
                              hidden: c.hidden,
                              custom: c.custom,
                              products: productCount(c.slug),
                            }}
                          />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon="layers" title="No sub-categories yet" text="Add one to give this category its first card and product list." />
        )}
      </Card>
    </div>
  );
}

export default function CategoryEditPage({ params }: PageProps<"/admin/categories/[slug]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <CategoryEdit params={params} />
    </Suspense>
  );
}
