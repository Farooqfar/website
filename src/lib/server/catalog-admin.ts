import "server-only";
import type { StoreData } from "@/lib/server/store";
import type { CatalogData } from "@/lib/store/types";

// Helpers for the admin's catalogue writes (categories, sub-categories and
// new products)

export function catalogOf(data: StoreData): CatalogData {
  data.catalog ??= { categories: {}, collections: {}, products: [] };
  return data.catalog;
}

export function slugify(text: string, max = 60) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/®|™/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, max)
      .replace(/-+$/g, "") || "item"
  );
}

// The slug itself, or the first free one with -2, -3… on the end
export function uniqueSlug(base: string, taken: Set<string>) {
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) {
    const next = `${base}-${i}`;
    if (!taken.has(next)) return next;
  }
}
