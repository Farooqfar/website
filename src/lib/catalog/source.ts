import "server-only";
import { buildCatalog, type Catalog } from "@/lib/catalog/data";
import { readStore, type StoreData } from "@/lib/server/store";

// The whole catalogue with the admin's categories, sub-categories and
// products merged in. Built once per saved version of the store: a save
// writes a new store object, so the next read builds a fresh catalogue.
const built = new WeakMap<StoreData, Catalog>();

// For code that already holds the store data
export function catalogFrom(data: StoreData): Catalog {
  let catalog = built.get(data);
  if (!catalog) {
    catalog = buildCatalog(data.catalog, Date.now());
    built.set(data, catalog);
  }
  return catalog;
}

// A product from store data already in hand, e.g. inside mutateStore()
export function productIn(data: StoreData, slug: string) {
  return catalogFrom(data).products.find((p) => p.slug === slug);
}

export async function getCatalog(): Promise<Catalog> {
  return catalogFrom(await readStore());
}

export async function catalogProduct(slug: string) {
  return (await getCatalog()).products.find((p) => p.slug === slug);
}
