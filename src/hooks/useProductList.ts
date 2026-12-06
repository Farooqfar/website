"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  normaliseProductListQuery,
  parseProductListQuery,
  productListSearch,
  type ProductListQuery,
} from "@/lib/catalog/query";
import { productListQuery } from "@/lib/query/options";

export type FixedFilters = Pick<ProductListQuery, "category" | "collection">;

// Product list state lives in the URL (shareable, back button works).
// Changing a filter updates the address with history.pushState, which
// Next.js syncs with useSearchParams without a server round trip; TanStack
// Query then fetches (or reads from cache) the matching page.
export function useProductList(fixed: FixedFilters) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const query = parseProductListQuery(searchParams, fixed);
  const result = useQuery(productListQuery(query));

  function navigate(changes: Partial<ProductListQuery>, { replace = false } = {}) {
    // Any filter change goes back to page 1 unless the page is the change
    const next = normaliseProductListQuery({ ...query, page: 1, ...changes });
    const url = `${pathname}${productListSearch(next)}`;
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }

  return { query, navigate, ...result };
}
