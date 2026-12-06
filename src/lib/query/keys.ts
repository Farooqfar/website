import type { ProductListQuery, ReviewFilter, ReviewSort } from "@/lib/catalog/query";

// The cache contract shared by the server and the browser. TanStack Query
// keys (browser cache) and Next.js cache tags (server cache) for the same
// data live side by side, so a write can update both.
// Keep this file free of server-only and client-only imports.

export const queryKeys = {
  all: ["catalog"] as const,
  categories: () => ["catalog", "categories"] as const,
  category: (slug: string) => ["catalog", "category", slug] as const,
  productLists: () => ["catalog", "products"] as const,
  productList: (query: ProductListQuery) => ["catalog", "products", query] as const,
  product: (slug: string) => ["catalog", "product", slug] as const,
  reviews: (slug: string, filter: ReviewFilter, sort: ReviewSort) =>
    ["catalog", "reviews", slug, { filter, sort }] as const,
  session: () => ["session"] as const,
  checkoutTotals: (input: { country: string; rateId?: string; coupon?: string; email?: string }) =>
    ["checkout", "totals", input] as const,
};

export const cacheTags = {
  catalog: "catalog",
  product: (slug: string) => `product:${slug}`,
  reviews: (slug: string) => `reviews:${slug}`,
  // Site copy the admin edits: announcement bar, homepage hero, FAQs, posts
  content: "content",
  // Shipping zones, payment methods, VAT and order rules
  settings: "settings",
};
