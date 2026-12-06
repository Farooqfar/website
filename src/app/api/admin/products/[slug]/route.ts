import type { NextRequest } from "next/server";
import { catalogProduct, getCatalog } from "@/lib/catalog/source";
import { productSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { catalogOf } from "@/lib/server/catalog-admin";
import { logActivity, mutateStore } from "@/lib/server/store";
import type { ProductEdit } from "@/lib/store/types";

// PATCH /api/admin/products/:slug: saves the product editor. The storefront
// applies these edits on top of the catalogue (lib/catalog/service.ts), and
// the catalogue cache expires, so the product page, lists, search, basket
// and checkout use the new name, prices and minimum on the next request.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/products/[slug]">) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "products", "products");
    const { slug } = await ctx.params;
    const product = await catalogProduct(slug);
    if (!product) throw new ApiError(404, "not_found", "We couldn't find that product.");
    const input = await readJson(req, productSchema, 64 * 1024);

    const known = new Set(
      product.options?.colours.map((c) => c.code) ??
        product.choices?.groups.find((g) => g.key === "colour")?.choices.map((c) => c.value) ??
        [],
    );
    const hiddenColours = input.hiddenColours.filter((c) => known.has(c));
    if (known.size && hiddenColours.length >= known.size) {
      throw new ApiError(422, "no_colours", "Keep at least one colour on the store.");
    }
    const tiers = input.tiers.map((t, i, list) => ({ min: t.min, max: i < list.length - 1 ? list[i + 1].min - 1 : null, price: t.price }));
    if (tiers[0].min !== 1) throw new ApiError(422, "first_tier", "The first price tier starts at 1.", { tiers: ["Start the first tier at 1"] });

    const paragraphs = input.description.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    const edit: ProductEdit = {
      name: input.name,
      description: paragraphs,
      status: input.status,
      retail: input.retail,
      trade: input.trade,
      quotes: input.quotes,
      stock: input.stock,
      lowStock: input.lowStock,
      minOrder: input.minOrder,
      tags: input.tags,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      hiddenColours,
      tiers,
      updatedAt: new Date().toISOString(),
      updatedBy: staff.name,
    };
    if (!input.retail && !input.trade) {
      throw new ApiError(422, "no_channel", "Sell the product to retail customers, trade customers or both.");
    }

    await mutateStore((data) => {
      data.productEdits[slug] = { ...data.productEdits[slug], ...edit };
      data.stock[slug] = input.stock;
      logActivity(data, staff.name, `${input.status === "draft" ? "saved as draft" : "updated"} ${input.name}`);
    });
    expire(cacheTags.catalog, cacheTags.product(slug));
    return json({ ok: true });
  });
}

// DELETE /api/admin/products/:slug: deletes a product made in the admin.
// Past orders keep their own copy of its name and price. Products that
// come with the catalogue can only be saved as drafts.
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/admin/products/[slug]">) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "products", "products");
    const { slug } = await ctx.params;
    const product = await catalogProduct(slug);
    if (!product) throw new ApiError(404, "not_found", "We couldn't find that product.");
    if (!(await getCatalog()).custom.has(slug)) {
      throw new ApiError(422, "built_in", "This product comes with the catalogue. Save it as a draft to hide it instead.");
    }
    await mutateStore((data) => {
      const name = data.productEdits[slug]?.name ?? product.name;
      const store = catalogOf(data);
      store.products = store.products.filter((p) => p.slug !== slug);
      delete data.productEdits[slug];
      delete data.stock[slug];
      data.models = data.models.filter((m) => m.slug !== slug);
      logActivity(data, staff.name, `deleted the product ${name}`);
    });
    expire(cacheTags.catalog, cacheTags.product(slug));
    return json({ ok: true });
  });
}
