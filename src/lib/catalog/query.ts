import { z } from "zod";

// Shared by the API routes (to validate what comes in) and the browser (to
// build URLs and TanStack Query keys). Both sides parse with the same
// schemas, so a URL always maps to exactly one cache entry.

export const slugSchema = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug");

// ------------------------------------------------------------ product lists

export const PRODUCT_SORTS = ["popularity", "price-asc", "price-desc", "newest"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const productSortLabels: Record<ProductSort, string> = {
  popularity: "Popularity",
  "price-asc": "Price, low to high",
  "price-desc": "Price, high to low",
  newest: "Newest",
};

export const PRODUCT_VIEWS = ["new", "featured"] as const;
export type ProductView = (typeof PRODUCT_VIEWS)[number];

export const PRODUCTS_PER_PAGE = 9;

const money = z.coerce.number().finite().min(0).max(100_000);

// Every field falls back to its default instead of failing, so a hand-edited
// or stale URL still shows a sensible page.
export const productListQuerySchema = z.object({
  category: slugSchema.optional().catch(undefined),
  collection: slugSchema.optional().catch(undefined),
  q: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v || undefined)
    .optional()
    .catch(undefined),
  view: z.enum(PRODUCT_VIEWS).optional().catch(undefined),
  sort: z.enum(PRODUCT_SORTS).catch("popularity"),
  page: z.coerce.number().int().min(1).max(500).catch(1),
  min: money.optional().catch(undefined),
  max: money.optional().catch(undefined),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function toRecord(source: ParamSource): Record<string, string | undefined> {
  if (source instanceof URLSearchParams) return Object.fromEntries(source.entries());
  return Object.fromEntries(
    Object.entries(source).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
}

export function parseProductListQuery(source: ParamSource, fixed?: Partial<ProductListQuery>) {
  const parsed = productListQuerySchema.parse({ ...toRecord(source), ...fixed });
  // A min above the max is a typo: swap them instead of returning nothing
  if (parsed.min !== undefined && parsed.max !== undefined && parsed.min > parsed.max) {
    [parsed.min, parsed.max] = [parsed.max, parsed.min];
  }
  return normaliseProductListQuery(parsed);
}

// Drops defaults and undefined values, in a fixed key order, so the same
// filters always give the same query key and URL.
export function normaliseProductListQuery(q: ProductListQuery): ProductListQuery {
  return {
    ...(q.category && { category: q.category }),
    ...(q.collection && { collection: q.collection }),
    ...(q.q && { q: q.q }),
    ...(q.view && { view: q.view }),
    sort: q.sort,
    page: q.page,
    ...(q.min !== undefined && { min: q.min }),
    ...(q.max !== undefined && { max: q.max }),
  };
}

// The part of the query that belongs in the page URL. The category and
// collection are already in the path, so they're left out.
export function productListSearch(q: ProductListQuery): string {
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
  if (q.view) params.set("view", q.view);
  if (q.sort !== "popularity") params.set("sort", q.sort);
  if (q.min !== undefined) params.set("min", String(q.min));
  if (q.max !== undefined) params.set("max", String(q.max));
  if (q.page > 1) params.set("page", String(q.page));
  const s = params.toString();
  return s ? `?${s}` : "";
}

// The full query for the API, path parts included.
export function productListApiSearch(q: ProductListQuery): string {
  const params = new URLSearchParams(productListSearch(q));
  if (q.category) params.set("category", q.category);
  if (q.collection) params.set("collection", q.collection);
  const s = params.toString();
  return s ? `?${s}` : "";
}

// ----------------------------------------------------------- category pages

export const COLLECTION_SORTS = ["popularity", "name"] as const;
export type CollectionSort = (typeof COLLECTION_SORTS)[number];
export const collectionSortLabels: Record<CollectionSort, string> = {
  popularity: "Popularity",
  name: "Name, A to Z",
};

// ------------------------------------------------------------------ reviews

export const REVIEW_FILTERS = ["all", "trade", "retail", "photos"] as const;
export type ReviewFilter = (typeof REVIEW_FILTERS)[number];

export const REVIEW_SORTS = ["recent", "highest", "lowest"] as const;
export type ReviewSort = (typeof REVIEW_SORTS)[number];
export const reviewSortLabels: Record<ReviewSort, string> = {
  recent: "Most recent",
  highest: "Highest rated",
  lowest: "Lowest rated",
};

export const REVIEWS_FIRST_PAGE = 3;
export const REVIEWS_PAGE = 10;

export const reviewQuerySchema = z.object({
  filter: z.enum(REVIEW_FILTERS).catch("all"),
  sort: z.enum(REVIEW_SORTS).catch("recent"),
  offset: z.coerce.number().int().min(0).max(10_000).catch(0),
  limit: z.coerce.number().int().min(1).max(20).catch(REVIEWS_FIRST_PAGE),
});

export type ReviewQuery = z.infer<typeof reviewQuerySchema>;
