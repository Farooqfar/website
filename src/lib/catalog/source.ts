import "server-only";
import { buildCatalog, type Catalog } from "@/lib/catalog/data";
import { readStore, type StoreData } from "@/lib/server/store";

// The whole catalogue with the admin's categories, sub-categories and
// products merged in. Built once per saved version of the store: a save
// writes a new store object, so the next read builds a fresh catalogue.
const built = new WeakMap<StoreData, Catalog>();

export function getCatalog(): Catalog {
  const data = readStore();
  let catalog = built.get(data);
  if (!catalog) {
    catalog = buildCatalog(data.catalog, Date.now());
    built.set(data, catalog);
  }
  return catalog;
}

export function catalogProduct(slug: string) {
  return getCatalog().products.find((p) => p.slug === slug);
}
