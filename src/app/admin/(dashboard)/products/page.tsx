import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, Empty, NoAccess, PageHeader, Pagination, StatusDot, TabLinks, Thumb, money, table } from "@/components/admin/AdminUI";
import { FilterBar } from "@/components/admin/AdminShell";
import { SelectAllBox, SelectBox, SelectionBar, SelectionProvider } from "@/components/admin/Selection";
import Icon from "@/components/ui/Icon";
import { ADMIN_PAGE_SIZE, canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { productRows, requireAdminPage, type ProductRow } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";

export const metadata: Metadata = { title: "Products" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const TABS: { value: string; label: string; test: (p: ProductRow) => boolean }[] = [
  { value: "", label: "All", test: () => true },
  { value: "live", label: "Live", test: (p) => p.status === "live" },
  { value: "draft", label: "Draft", test: (p) => p.status === "draft" },
  { value: "low", label: "Low stock", test: (p) => p.stockState === "low" },
  { value: "out", label: "Out of stock", test: (p) => p.stockState === "out" },
];
const unitLabel = (unit: string, n: number) => (unit === "metre" ? `${n.toLocaleString("en-GB")} m` : unit === "roll" ? `${n.toLocaleString("en-GB")} rolls` : unit === "pack" ? `${n.toLocaleString("en-GB")} packs` : n.toLocaleString("en-GB"));

async function Products({ searchParams }: { searchParams: Promise<Search> }) {
  const { staff, allowed } = await requireAdminPage("/admin/products", "products");
  if (!allowed) return <NoAccess area="products" />;
  const params = await searchParams;
  const tab = TABS.find((t) => t.value === one(params.status)) ?? TABS[0];
  const category = one(params.category);
  const model = one(params.model);
  const sold = one(params.sold);
  const q = one(params.q).trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);

  const data = await readStore();
  const { categories } = await getCatalog();
  const categoryName = new Map(categories.map((c) => [c.slug, c.name]));
  const all = productRows(data);
  const filtered = all.filter(
    (p) =>
      (!category || p.categorySlug === category) &&
      (!model || (model === "none" ? !p.model : p.model === model)) &&
      (!sold || (sold === "retail" ? p.soldTo.retail && !p.soldTo.trade : sold === "trade" ? p.soldTo.trade && !p.soldTo.retail : p.soldTo.retail && p.soldTo.trade)) &&
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)),
  );
  const rows = filtered.filter(tab.test);
  const pageCount = Math.max(1, Math.ceil(rows.length / ADMIN_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const shown = rows.slice((current - 1) * ADMIN_PAGE_SIZE, current * ADMIN_PAGE_SIZE);
  const usedCategories = new Set(all.map((p) => p.categorySlug));

  const href = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (one(v) && k !== "page") next.set(k, one(v));
    for (const [k, v] of Object.entries(changes)) {
      if (v === "" || v === 1) next.delete(k);
      else next.set(k, String(v));
    }
    return `/admin/products${next.size ? `?${next}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        text={`${all.length.toLocaleString("en-GB")} products in ${usedCategories.size} categories`}
        actions={
          <>
            <AdminLinkButton href="/api/admin/export/products" icon="download">
              Export
            </AdminLinkButton>
            <AdminLinkButton href="/admin/categories" icon="layers">
              Categories
            </AdminLinkButton>
            {canChange(staff.role, "products") && (
              <AdminLinkButton href="/admin/products/new" icon="plus" variant="primary">
                Add product
              </AdminLinkButton>
            )}
          </>
        }
      />

      <TabLinks label="Product status" tabs={TABS.map((t) => ({ label: t.label, count: filtered.filter(t.test).length, href: href({ status: t.value }), active: t === tab }))} />

      <section aria-label="Product list" className="border border-[#e2e6ec] bg-white">
        <FilterBar
          search="Search by name or SKU"
          filters={[
            { name: "category", label: "Category", options: [{ value: "", label: "All" }, ...categories.filter((c) => usedCategories.has(c.slug)).map((c) => ({ value: c.slug, label: c.name }))] },
            { name: "model", label: "3D model", options: [{ value: "", label: "Any" }, { value: "live", label: "Live" }, { value: "review", label: "In review" }, { value: "none", label: "None" }] },
            { name: "sold", label: "Sold to", options: [{ value: "", label: "Anyone" }, { value: "both", label: "Retail and trade" }, { value: "retail", label: "Retail only" }, { value: "trade", label: "Trade only" }] },
          ]}
        />
        {shown.length ? (
          <SelectionProvider ids={shown.map((p) => p.slug)}>
            <SelectionBar noun="product" exportHref="/api/admin/export/products" />
            <div className={table.wrap}>
              <table className={`${table.table} min-w-[980px]`}>
                <thead>
                  <tr>
                    <th className={`${table.th} w-10`}>
                      <SelectAllBox label="Select all products on this page" />
                    </th>
                    <th className={table.th}>Product</th>
                    <th className={table.th}>Category</th>
                    <th className={`${table.th} text-right`}>Variants</th>
                    <th className={`${table.th} text-right`}>Stock</th>
                    <th className={`${table.th} text-right`}>Retail</th>
                    <th className={`${table.th} text-right`}>Trade from</th>
                    <th className={table.th}>3D model</th>
                    <th className={table.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.slug} className={table.row}>
                      <td className={table.td}>
                        <SelectBox id={p.slug} label={`Select ${p.name}`} />
                      </td>
                      <td className={table.td}>
                        <Link href={`/admin/products/${p.slug}`} className="group flex items-center gap-3">
                          <Thumb src={p.image} />
                          <span className="min-w-0">
                            <span className="block max-w-80 truncate font-medium text-ink group-hover:text-navy group-hover:underline">{p.name}</span>
                            <span className="block text-xs text-muted">
                              {p.sku}, {p.brand}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className={`${table.td} text-body`}>{categoryName.get(p.categorySlug) ?? p.categorySlug}</td>
                      <td className={`${table.td} ${table.num} text-body`}>{p.variants}</td>
                      <td className={`${table.td} text-right whitespace-nowrap`}>
                        {p.stockState === "made" ? (
                          <span className="text-body">Made to order</span>
                        ) : (
                          <>
                            <span className={`block tabular-nums ${p.stockState === "ok" ? "text-body" : "text-[#c2410c]"}`}>{unitLabel(p.unit, p.stock)}</span>
                            {p.stockState !== "ok" && <span className="block text-[11px] text-muted">Reorder at {unitLabel(p.unit, p.lowStock)}</span>}
                          </>
                        )}
                      </td>
                      <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(p.retail)}</td>
                      <td className={`${table.td} ${table.num} text-muted`}>{money(p.tradeFrom)}</td>
                      <td className={`${table.td} whitespace-nowrap`}>
                        {p.model === "live" ? (
                          <span className="inline-flex items-center gap-1.5 text-body">
                            <Icon name="cube" size={14} />
                            Live
                          </span>
                        ) : p.model ? (
                          <span className="text-muted">{p.model === "review" ? "In review" : p.model === "too_large" ? "Too large" : "To upload"}</span>
                        ) : (
                          <span className="text-muted">None</span>
                        )}
                      </td>
                      <td className={table.td}>
                        {p.status === "draft" ? (
                          <StatusDot tone="grey">Draft</StatusDot>
                        ) : p.stockState === "out" ? (
                          <StatusDot tone="red">Out of stock</StatusDot>
                        ) : p.stockState === "low" ? (
                          <StatusDot tone="orange">Low stock</StatusDot>
                        ) : (
                          <StatusDot tone="green">Live</StatusDot>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SelectionProvider>
        ) : (
          <Empty icon="box" title={q ? `No products match “${one(params.q)}”` : "No products here"} text="Try another tab or clear the filters." action={<AdminLinkButton href="/admin/products">Show every product</AdminLinkButton>} />
        )}
        {shown.length > 0 && <Pagination page={current} pageCount={pageCount} total={rows.length} noun="products" pageSize={ADMIN_PAGE_SIZE} hrefFor={(p) => href({ page: p })} />}
      </section>
    </div>
  );
}

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}
