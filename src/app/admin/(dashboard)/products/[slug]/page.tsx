import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminSkeleton, ArrowLink, Card, Facts, NoAccess, fmtDay } from "@/components/admin/AdminUI";
import ProductForm, { type ProductFormData } from "@/components/admin/ProductForm";
import { canChange, canView } from "@/config/admin";
import { DeleteProductButton, ProductPhotosEditor } from "@/components/admin/CustomProductTools";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";
import { pictureLibrary } from "@/lib/server/uploads";

export const instant = false;
export const metadata: Metadata = { title: "Edit product" };

const modelStatus = { live: "Live on the store", review: "Waiting for review", too_large: "Too large to publish", to_upload: "Not uploaded yet" } as const;

async function ProductEdit({ params }: { params: PageProps<"/admin/products/[slug]">["params"] }) {
  const { slug } = await params;
  const { staff, allowed } = await requireAdminPage(`/admin/products/${slug}`, "products");
  if (!allowed) return <NoAccess area="products" />;
  const { categories, collections, products, custom } = await getCatalog();
  const base = products.find((p) => p.slug === slug);
  if (!base) notFound();
  const isCustom = custom.has(slug);
  const change = canChange(staff.role, "products");
  const data = await readStore();
  const e = data.productEdits[slug];
  const model = data.models.find((m) => m.slug === slug);
  // Units on open orders that haven't left yet
  const reserved = data.orders
    .filter((o) => o.status === "paid" || o.status === "processing" || o.status === "on_account" || o.status === "awaiting_payment")
    .flatMap((o) => o.lines)
    .filter((l) => l.slug === slug)
    .reduce((s, l) => s + l.quantity, 0);

  const product: ProductFormData = {
    slug,
    sku: base.sku,
    brand: base.brand,
    category: categories.find((c) => c.slug === base.categorySlug)?.name ?? base.categorySlug,
    collection: collections.find((c) => c.slug === base.collectionSlug)?.title ?? base.collectionSlug,
    unit: base.unit,
    madeToOrder: base.madeToOrder,
    colours:
      base.options?.colours ??
      base.choices?.groups.find((g) => g.key === "colour")?.choices.map((c) => ({ code: c.value, name: c.label, hex: c.hex ?? "#d9dde3" })) ??
      [],
    variants: base.options?.colours.length || base.choices?.groups.reduce((n, g) => n * Math.max(1, g.choices.length), 1) || 1,
    values: {
      name: e?.name ?? base.name,
      description: (e?.description?.length ? e.description : base.description).join("\n\n"),
      status: e?.status ?? "live",
      retail: e?.retail ?? true,
      trade: e?.trade ?? true,
      quotes: e?.quotes ?? true,
      stock: e?.stock ?? data.stock[slug] ?? 0,
      lowStock: e?.lowStock ?? data.settings.lowStockDefault,
      minOrder: e?.minOrder ?? base.minOrder,
      tags: e?.tags ?? "",
      seoTitle: e?.seoTitle ?? "",
      seoDescription: e?.seoDescription ?? "",
      hiddenColours: e?.hiddenColours ?? [],
      tiers: e?.tiers?.length ? e.tiers : base.tiers,
    },
    reserved,
    defaultMoq: data.settings.defaultMoq,
    updated: e?.updatedAt ? `last edited ${fmtDay(e.updatedAt)} by ${e.updatedBy}` : null,
  };

  const media = (
    <Card title="Images and 3D model" text="The 3D model opens in the product viewer on the store. Customers can turn and zoom it.">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#f5f5f7]">
          <Image src={base.image.src} alt={base.image.alt} fill sizes="(min-width: 1280px) 420px, 90vw" className="object-contain p-4" />
        </div>
        <div>
          {model?.file ? (
            <>
              <p className="text-[13px]/5 font-medium break-all text-ink">{model.file}</p>
              <p className="text-xs text-muted">{modelStatus[model.status]}</p>
              <div className="mt-4">
                <Facts
                  rows={[
                    { label: "File size", value: model.sizeMb !== null ? `${model.sizeMb} MB of 4 MB` : "Unknown" },
                    { label: "Polygons", value: model.polygons?.toLocaleString("en-GB") ?? "Unknown" },
                    { label: "Textures", value: model.textures ?? "None" },
                  ]}
                />
              </div>
            </>
          ) : (
            <p className="text-[13px]/5 text-muted">No 3D model for this product yet.</p>
          )}
          {canView(staff.role, "products") && (
            <ArrowLink href="/admin/models" className="mt-4">
              Manage 3D models
            </ArrowLink>
          )}
        </div>
      </div>
      {!isCustom && base.images.length > 1 && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-medium text-navy">Photos</p>
          <ul className="flex flex-wrap gap-2">
            {base.images.slice(0, 8).map((img, i) => (
              <li key={`${img.src}-${i}`} className="relative size-16 overflow-hidden border border-[#e2e6ec] bg-[#f5f5f7]">
                <Image src={img.src} alt={img.alt} fill sizes="64px" className="object-cover" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );

  return (
    <div className="space-y-6">
      <ProductForm
        key={e?.updatedAt ?? "catalogue"}
        product={product}
        lists={data.priceLists}
        canChange={change}
        media={
          <>
            {isCustom && <ProductPhotosEditor key={base.images.map((i) => i.src).join()} slug={slug} images={base.images.map((i) => i.src)} library={pictureLibrary()} canChange={change} />}
            {media}
          </>
        }
      />
      {isCustom && change && (
        <div className="xl:w-[300px] xl:ml-auto">
          <DeleteProductButton slug={slug} name={e?.name ?? base.name} />
        </div>
      )}
    </div>
  );
}

export default function ProductEditPage({ params }: PageProps<"/admin/products/[slug]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <ProductEdit params={params} />
    </Suspense>
  );
}
