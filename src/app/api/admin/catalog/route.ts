import type { NextRequest } from "next/server";
import { getCatalog } from "@/lib/catalog/source";
import { catalogActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { catalogOf, slugify, uniqueSlug } from "@/lib/server/catalog-admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";
import { imageExists } from "@/lib/server/uploads";

const missingPicture = (field: string) => new ApiError(422, "no_image", "That picture is missing. Upload it again.", { [field]: ["Upload the picture again"] });

// POST /api/admin/catalog: categories and sub-categories (add, edit, hide,
// delete) and the photos of products made in the admin. The catalogue
// cache expires after each change, so the menus, category pages and
// product lists show it on the next request.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "products", "catalog");
    const input = await readJson(req, catalogActionSchema, 32 * 1024);
    const catalog = await getCatalog();
    const now = new Date().toISOString();

    const result = await mutateStore((data) => {
      const store = catalogOf(data);
      switch (input.action) {
        case "category_save": {
          if (!imageExists(input.banner)) throw missingPicture("banner");
          const existing = input.slug ? catalog.categories.find((c) => c.slug === input.slug) : undefined;
          if (input.slug && !existing) throw new ApiError(404, "not_found", "We couldn't find that category.");
          const slug = existing?.slug ?? uniqueSlug(slugify(input.name), new Set(catalog.categories.map((c) => c.slug)));
          store.categories[slug] = {
            slug,
            name: input.name,
            description: input.description,
            banner: input.banner,
            hidden: input.hidden,
            custom: existing ? existing.custom : true,
            updatedAt: now,
            updatedBy: staff.name,
          };
          logActivity(data, staff.name, existing ? `updated the category ${input.name}` : `added the category ${input.name}`);
          return { slug };
        }
        case "category_delete": {
          const existing = catalog.categories.find((c) => c.slug === input.slug);
          if (!existing) throw new ApiError(404, "not_found", "We couldn't find that category.");
          if (!existing.custom) throw new ApiError(422, "built_in", "This category comes with the catalogue. Hide it from the website instead.");
          if (catalog.collections.some((c) => c.categorySlug === input.slug)) {
            throw new ApiError(422, "not_empty", "Delete its sub-categories first.");
          }
          delete store.categories[input.slug];
          logActivity(data, staff.name, `deleted the category ${existing.name}`);
          return { slug: input.slug };
        }
        case "collection_save": {
          if (!imageExists(input.image)) throw missingPicture("image");
          if (input.banner && !imageExists(input.banner)) throw missingPicture("banner");
          const category = catalog.categories.find((c) => c.slug === input.categorySlug);
          if (!category) throw new ApiError(422, "category", "Pick a category.", { categorySlug: ["Pick a category"] });
          const existing = input.slug ? catalog.collections.find((c) => c.slug === input.slug) : undefined;
          if (input.slug && !existing) throw new ApiError(404, "not_found", "We couldn't find that sub-category.");
          const slug = existing?.slug ?? uniqueSlug(slugify(input.name), new Set(catalog.collections.map((c) => c.slug)));
          store.collections[slug] = {
            slug,
            // Sub-categories that come with the catalogue stay in their category
            categorySlug: existing && !existing.custom ? existing.categorySlug : input.categorySlug,
            name: input.name,
            description: input.description,
            image: input.image,
            banner: input.banner,
            hidden: input.hidden,
            custom: existing ? existing.custom : true,
            updatedAt: now,
            updatedBy: staff.name,
          };
          logActivity(data, staff.name, existing ? `updated the sub-category ${input.name}` : `added the sub-category ${input.name} to ${category.name}`);
          return { slug };
        }
        case "collection_delete": {
          const existing = catalog.collections.find((c) => c.slug === input.slug);
          if (!existing) throw new ApiError(404, "not_found", "We couldn't find that sub-category.");
          if (!existing.custom) throw new ApiError(422, "built_in", "This sub-category comes with the catalogue. Hide it from the website instead.");
          if (catalog.products.some((p) => p.collectionSlug === input.slug)) {
            throw new ApiError(422, "not_empty", "Move or delete its products first.");
          }
          delete store.collections[input.slug];
          logActivity(data, staff.name, `deleted the sub-category ${existing.name}`);
          return { slug: input.slug };
        }
        case "product_images": {
          const product = store.products.find((p) => p.slug === input.slug);
          if (!product) throw new ApiError(422, "built_in", "Only products added in the admin can change their photos here.");
          if (input.images.some((src) => !imageExists(src))) throw missingPicture("images");
          product.images = input.images.map((src, i) => ({ src, alt: i === 0 ? product.name : `${product.name}, photo ${i + 1}` }));
          data.productEdits[product.slug] = { ...data.productEdits[product.slug], updatedAt: now, updatedBy: staff.name };
          logActivity(data, staff.name, `changed the photos of ${data.productEdits[product.slug]?.name ?? product.name}`);
          return { slug: product.slug };
        }
      }
    });

    expire(cacheTags.catalog, ...(input.action === "product_images" ? [cacheTags.product(input.slug)] : []));
    return json({ ok: true, slug: result.slug });
  });
}
