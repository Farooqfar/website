import type { NextRequest } from "next/server";
import { zipOptions } from "@/lib/catalog/data";
import { getCatalog } from "@/lib/catalog/source";
import { newProductSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { catalogOf, slugify, uniqueSlug } from "@/lib/server/catalog-admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";
import { imageExists } from "@/lib/server/uploads";
import type { CustomProduct } from "@/lib/store/types";

// POST /api/admin/products: adds a product to a sub-category. It's saved
// in full in the store's catalogue; status, channels, stock and search tags
// go in its product edit like every other product's, so the product editor
// works on it straight away.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "products", "products");
    const input = await readJson(req, newProductSchema, 128 * 1024);
    const catalog = await getCatalog();

    const collection = catalog.collections.find((c) => c.slug === input.collectionSlug);
    if (!collection) throw new ApiError(422, "collection", "Pick a sub-category.", { collectionSlug: ["Pick a sub-category"] });
    const isZip = collection.categorySlug === "ykk-zips" && collection.slug !== "zip-accessories";

    const fields: Record<string, string[]> = {};
    if (catalog.products.some((p) => p.sku.toUpperCase() === input.sku.toUpperCase())) fields.sku = ["Another product has this SKU"];
    if (input.images.some((src) => !imageExists(src))) fields.images = ["A photo is missing. Upload it again"];
    if (!input.retail && !input.trade) fields.channels = ["Sell it to retail customers, trade customers or both"];
    if (input.leadTimeWeeks[1] < input.leadTimeWeeks[0]) fields.leadTimeWeeks = ["The second number can't be smaller than the first"];
    if (isZip && !input.zipColours.length) fields.zipColours = ["Pick at least one tape colour"];
    const groups = isZip ? [] : (input.choices?.groups ?? []).filter((g) => g.choices.length > 0);
    for (const g of groups) {
      const values = g.choices.map((c) => c.value.toLowerCase());
      if (new Set(values).size !== values.length) fields[`choices.${g.key}`] = [`Two ${g.label.toLowerCase()} choices share a code`];
      if (g.key === "colour" && g.choices.some((c) => c.value.length > 12 || !c.hex)) fields[`choices.${g.key}`] = ["Give every colour a code of up to 12 characters and a swatch"];
    }
    if (new Set(groups.map((g) => g.key)).size !== groups.length) fields.choices = ["Each kind of choice can only be used once"];
    const tiers = input.tiers.map((t, i, list) => ({ min: t.min, max: i < list.length - 1 ? list[i + 1].min - 1 : null, price: t.price }));
    if (tiers[0].min !== 1) fields.tiers = ["Start the first tier at 1"];
    if (tiers.some((t) => t.price <= 0)) fields.tiers = ["Give every tier a price"];
    if (Object.keys(fields).length) throw new ApiError(422, "invalid", "Check the highlighted fields.", fields);

    // "new" is the Add product page
    const slug = uniqueSlug(slugify(input.name, 80), new Set([...catalog.products.map((p) => p.slug), "new"]));
    const now = new Date().toISOString();
    const product: CustomProduct = {
      slug,
      sku: input.sku.toUpperCase(),
      name: input.name,
      brand: input.brand,
      collectionSlug: collection.slug,
      unit: input.unit,
      images: input.images.map((src, i) => ({ src, alt: i === 0 ? input.name : `${input.name}, photo ${i + 1}` })),
      tiers,
      madeToOrder: input.madeToOrder,
      minOrder: input.minOrder,
      leadTimeWeeks: input.madeToOrder ? input.leadTimeWeeks : [0, 1],
      colourLabel: input.colourLabel,
      description: input.description.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
      specifications: input.specifications,
      options: isZip ? zipOptions(input.zipColours) : null,
      choices: groups.length && input.choices ? { title: input.choices.title, groups } : null,
      createdAt: now,
      createdBy: staff.name,
    };

    await mutateStore((data) => {
      catalogOf(data).products.push(product);
      data.productEdits[slug] = {
        status: input.status,
        retail: input.retail,
        trade: input.trade,
        quotes: input.quotes,
        stock: input.stock,
        lowStock: input.lowStock,
        tags: input.tags,
        updatedAt: now,
        updatedBy: staff.name,
      };
      data.stock[slug] = input.stock;
      logActivity(data, staff.name, `added ${input.name} to ${collection.name}${input.status === "draft" ? " as a draft" : ""}`);
    });
    expire(cacheTags.catalog);
    return json({ ok: true, slug }, { status: 201 });
  });
}
