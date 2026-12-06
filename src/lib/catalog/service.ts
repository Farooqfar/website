import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { reviewsFor, type CollectionRow } from "@/lib/catalog/data";
import {
  PRODUCTS_PER_PAGE,
  type CollectionSort,
  type ProductListQuery,
  type ReviewQuery,
} from "@/lib/catalog/query";
import type {
  Category,
  Collection,
  MadeToOrderRange,
  MenuCategory,
  Product,
  ProductListResult,
  ProductSummary,
  ReviewPage,
} from "@/lib/catalog/types";
import { getCatalog } from "@/lib/catalog/source";
import { cacheTags } from "@/lib/query/keys";
import { readStore } from "@/lib/server/store";
import type { ProductEdit } from "@/lib/store/types";

// Read side of the catalogue. Server components and API routes both call
// these, and every read is cached with `use cache`, so pages can be
// prerendered and the API answers from memory.
// When the NestJS API arrives (weeks 3–9) only the bodies change: fetch from
// it instead of the sample data, keep the signatures.

// The catalogue as the shop sells it: the sample data with the changes
// staff make in the admin (name, description, price tiers, minimum order,
// colours taken off). Products set to draft leave the store. Every cached
// read below is tagged "catalog", which the admin expires after a save.
function applyEdit(p: Product, e: ProductEdit | undefined): Product {
  if (!e) return p;
  const tiers = e.tiers?.length ? e.tiers : p.tiers;
  const hidden = new Set(e.hiddenColours ?? []);
  const colours = p.options?.colours.filter((c) => !hidden.has(c.code));
  // Shades taken off the store, for ranges with a colour choice (keep one)
  const choices = p.choices && {
    ...p.choices,
    groups: p.choices.groups.map((g) => {
      if (g.key !== "colour") return g;
      const left = g.choices.filter((c) => !hidden.has(c.value));
      return left.length ? { ...g, choices: left } : g;
    }),
  };
  return {
    ...p,
    choices,
    name: e.name?.trim() || p.name,
    description: e.description?.length ? e.description : p.description,
    tiers,
    price: tiers[0].price,
    fromPrice: tiers[tiers.length - 1].price,
    minOrder: e.minOrder ?? p.minOrder,
    options: p.options && colours?.length ? { ...p.options, colours } : p.options,
    seoTitle: e.seoTitle?.trim() || undefined,
    seoDescription: e.seoDescription?.trim() || undefined,
    searchTags: e.tags?.trim() || undefined,
  };
}

// What the shop shows: hidden categories and sub-categories leave it with
// their products, and so do products saved as drafts. Product counts and
// the number of sub-categories follow what's left.
async function catalogue() {
  const { categories: allCategories, collections: allCollections, products: all, productMeta } = await getCatalog();
  const edits = (await readStore()).productEdits;
  const hiddenCategories = new Set(allCategories.filter((c) => c.hidden).map((c) => c.slug));
  const hiddenCollections = new Set(
    allCollections.filter((c) => c.hidden || hiddenCategories.has(c.categorySlug)).map((c) => c.slug),
  );
  const products = all
    .filter((p) => edits[p.slug]?.status !== "draft" && !hiddenCollections.has(p.collectionSlug))
    .map((p) => applyEdit(p, edits[p.slug]));
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.collectionSlug, (counts.get(p.collectionSlug) ?? 0) + 1);
  const collections = allCollections
    .filter((c) => !hiddenCollections.has(c.slug))
    .map((c) => ({ ...c, productCount: counts.get(c.slug) ?? 0 }));
  const categories: Category[] = allCategories
    .filter((c) => !c.hidden)
    .map(({ hidden: _h, custom: _c, ...c }) => {
      void _h;
      void _c;
      return { ...c, collectionCount: collections.filter((x) => x.categorySlug === c.slug && x.listed).length };
    });
  return {
    categories,
    collections,
    productMeta,
    products,
    bySlug: new Map(products.map((p) => [p.slug, p])),
    bySku: new Map(products.map((p) => [p.sku.toUpperCase(), p])),
  };
}

// Who a product is sold to, as set in the admin (both by default)
export async function salesChannels(slug: string): Promise<{ retail: boolean; trade: boolean; quotes: boolean }> {
  const e = (await readStore()).productEdits[slug];
  return { retail: e?.retail ?? true, trade: e?.trade ?? true, quotes: e?.quotes ?? true };
}

// Products that need no options, so they can go straight in by SKU
export async function getQuickOrderProducts(): Promise<{ sku: string; name: string; slug: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  return (await catalogue())
    .products.filter((p) => p.options === null && p.choices === null)
    .map((p) => ({ sku: p.sku, name: p.name, slug: p.slug }));
}

// Quick order: products by SKU (case doesn't matter)
export async function getProductBySku(sku: string): Promise<Product | null> {
  return (await catalogue()).bySku.get(sku.trim().toUpperCase()) ?? null;
}

export function toSummary(p: Product): ProductSummary {
  return {
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    image: p.image,
    price: p.price,
    fromPrice: p.fromPrice,
    unit: p.unit,
    categorySlug: p.categorySlug,
    collectionSlug: p.collectionSlug,
    madeToOrder: p.madeToOrder,
  };
}

function publicCollection(c: CollectionRow): Collection {
  const { listed: _listed, hidden: _hidden, custom: _custom, ...rest } = c;
  void _listed;
  void _hidden;
  void _custom;
  return rest;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  return (await catalogue()).categories;
}

export async function getCategory(
  slug: string,
  sort: CollectionSort = "popularity",
): Promise<{ category: Category; collections: Collection[] } | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  const { categories, collections } = await catalogue();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return null;
  const list = collections
    .filter((c) => c.categorySlug === slug && c.listed)
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.popularity - a.popularity))
    .map(publicCollection);
  return { category, collections: list };
}

export async function getCollection(
  categorySlug: string,
  collectionSlug: string,
): Promise<{ category: Category; collection: Collection } | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  const { categories, collections } = await catalogue();
  const category = categories.find((c) => c.slug === categorySlug);
  const collection = collections.find(
    (c) => c.slug === collectionSlug && c.categorySlug === categorySlug && c.listed,
  );
  if (!category || !collection) return null;
  return { category, collection: publicCollection(collection) };
}

// Header drop-downs: every category with its listed collections
export async function getMenu(): Promise<MenuCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  const { categories, collections } = await catalogue();
  return categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    description: category.description,
    banner: category.banner,
    collections: collections
      .filter((c) => c.categorySlug === category.slug && c.listed)
      .sort((a, b) => b.popularity - a.popularity)
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        image: c.image,
        href: `/collections/${category.slug}/${c.slug}`,
      })),
  }));
}

// Top collections across the shop, for the "Featured collections" menu
export async function getFeaturedCollections(limit = 4): Promise<Collection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  return (await catalogue())
    .collections.filter((c) => c.listed)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, limit)
    .map(publicCollection);
}

const niceFloor = (n: number) => Math.floor(n * 2) / 2;
const niceCeil = (n: number) => Math.ceil(n * 2) / 2;

export async function listProducts(query: ProductListQuery): Promise<ProductListResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);

  const { products, productMeta } = await catalogue();
  const needle = query.q?.toLowerCase();
  // Everything that narrows the set except price, so the price slider's
  // bounds don't collapse to the current selection
  const scoped = products.filter((p) => {
    if (p.collectionSlug === "zip-accessories" && !query.collection && !needle) return false;
    if (query.category && p.categorySlug !== query.category) return false;
    if (query.collection && p.collectionSlug !== query.collection) return false;
    if (query.view === "new" && (productMeta.get(p.slug)?.addedDaysAgo ?? 99) > 30) return false;
    if (query.view === "featured" && (productMeta.get(p.slug)?.popularity ?? 0) < 85) return false;
    if (needle) {
      const haystack = `${p.name} ${p.brand} ${p.brandLine} ${p.collectionSlug.replace(/-/g, " ")} ${p.searchTags ?? ""}`.toLowerCase();
      if (!needle.split(/\s+/).every((word) => haystack.includes(word))) return false;
    }
    return true;
  });

  const prices = scoped.map((p) => p.price);
  const priceBounds = prices.length
    ? { min: niceFloor(Math.min(...prices)), max: niceCeil(Math.max(...prices)) }
    : { min: 0, max: 0 };

  const filtered = scoped.filter(
    (p) =>
      (query.min === undefined || p.price >= query.min) &&
      (query.max === undefined || p.price <= query.max),
  );

  const meta = (slug: string) => productMeta.get(slug) ?? { popularity: 0, addedDaysAgo: 99 };
  const sorted = [...filtered].sort((a, b) => {
    switch (query.sort) {
      case "price-asc":
        return a.price - b.price || a.name.localeCompare(b.name);
      case "price-desc":
        return b.price - a.price || a.name.localeCompare(b.name);
      case "newest":
        return meta(a.slug).addedDaysAgo - meta(b.slug).addedDaysAgo;
      default:
        return meta(b.slug).popularity - meta(a.slug).popularity;
    }
  });

  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE));
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * PRODUCTS_PER_PAGE;

  return {
    items: sorted.slice(start, start + PRODUCTS_PER_PAGE).map(toSummary),
    page,
    pageSize: PRODUCTS_PER_PAGE,
    total,
    pageCount,
    priceBounds,
  };
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog, cacheTags.product(slug));
  return (await catalogue()).bySlug.get(slug) ?? null;
}

export async function getProductSummaries(slugs: string[]): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  const { bySlug } = await catalogue();
  return slugs.flatMap((s) => {
    const p = bySlug.get(s);
    return p ? [toSummary(p)] : [];
  });
}

export async function getReviews(slug: string, query: ReviewQuery): Promise<ReviewPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.reviews(slug));
  const product = (await catalogue()).bySlug.get(slug);
  if (!product) return null;

  const all = reviewsFor(product).filter((r) => {
    if (query.filter === "trade") return r.buyerType === "trade";
    if (query.filter === "retail") return r.buyerType === "retail";
    if (query.filter === "photos") return r.hasPhotos;
    return true;
  });
  all.sort((a, b) => {
    if (query.sort === "highest") return b.rating - a.rating || b.date.localeCompare(a.date);
    if (query.sort === "lowest") return a.rating - b.rating || b.date.localeCompare(a.date);
    return b.date.localeCompare(a.date);
  });

  const end = query.offset + query.limit;
  return {
    items: all.slice(query.offset, end),
    total: all.length,
    nextOffset: end < all.length ? end : null,
  };
}

// Products a made-to-order specification can start from. For zips that's
// every made-to-order zip; threads, hook and loop and ribbons are matched
// from the stock range, so the whole category counts. Spare sliders and
// stops are left out.
export async function getMadeToOrderRange(categorySlug: string): Promise<MadeToOrderRange> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalog);
  const { products, collections, productMeta } = await catalogue();
  const popularity = (slug: string) => productMeta.get(slug)?.popularity ?? 0;
  const list = products
    .filter(
      (p) =>
        p.categorySlug === categorySlug &&
        p.collectionSlug !== "zip-accessories" &&
        (categorySlug !== "ykk-zips" || p.madeToOrder),
    )
    .sort((a, b) => popularity(b.slug) - popularity(a.slug));

  const counts = new Map<string, number>();
  for (const p of list) counts.set(p.collectionSlug, (counts.get(p.collectionSlug) ?? 0) + 1);
  const groups = collections
    .filter((c) => counts.has(c.slug))
    .sort((a, b) => b.popularity - a.popularity)
    .map((c) => ({ slug: c.slug, name: c.name, count: counts.get(c.slug) ?? 0 }));

  // Lead time and minimum order only from products that are themselves made
  // to order: a stock ribbon's next-day dispatch says nothing about one dyed
  // to match, so those pages say "with your quote" instead.
  const made = list.filter((p) => p.madeToOrder);
  return {
    collections: groups,
    products: list.map(toSummary),
    leadTimeWeeks: made.length
      ? [Math.min(...made.map((p) => p.leadTimeWeeks[0])), Math.max(...made.map((p) => p.leadTimeWeeks[1]))]
      : null,
    minOrder: made.length ? Math.min(...made.map((p) => p.minOrder)) : null,
  };
}

// ------------------------------------------------- for generateStaticParams

// Pages that exist at build time are prerendered. Categories, sub-categories
// and products added later render on their first visit and are cached.
export async function getCategoryParams() {
  return (await catalogue()).categories.map((c) => ({ category: c.slug }));
}

export async function getCollectionParams() {
  return (await catalogue())
    .collections.filter((c) => c.listed)
    .map((c) => ({ category: c.categorySlug, collection: c.slug }));
}

export async function getProductParams() {
  return (await catalogue()).products.map((p) => ({ slug: p.slug }));
}
