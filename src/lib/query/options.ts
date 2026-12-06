import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/client";
import {
  REVIEWS_FIRST_PAGE,
  REVIEWS_PAGE,
  productListApiSearch,
  type ProductListQuery,
  type ReviewFilter,
  type ReviewSort,
} from "@/lib/catalog/query";
import type { ProductListResult, ReviewPage } from "@/lib/catalog/types";
import type { SessionState } from "@/lib/session/types";
import { queryKeys } from "@/lib/query/keys";

// Query options used by the browser. Server components prefetch with the
// same keys (queryKeys) and their own query functions, then hand the result
// over through <HydrationBoundary>.

export const productListQuery = (query: ProductListQuery) =>
  queryOptions({
    queryKey: queryKeys.productList(query),
    queryFn: ({ signal }) => apiGet<ProductListResult>(`/api/products${productListApiSearch(query)}`, signal),
    staleTime: 60_000,
    // Keep the current page on screen while the next one loads
    placeholderData: keepPreviousData,
  });

export const reviewsQuery = (slug: string, filter: ReviewFilter, sort: ReviewSort) =>
  infiniteQueryOptions({
    queryKey: queryKeys.reviews(slug, filter, sort),
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({
        filter,
        sort,
        offset: String(pageParam),
        limit: String(pageParam === 0 ? REVIEWS_FIRST_PAGE : REVIEWS_PAGE),
      });
      return apiGet<ReviewPage>(`/api/products/${encodeURIComponent(slug)}/reviews?${params}`, signal);
    },
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset,
    staleTime: 5 * 60_000,
  });

export const sessionQuery = () =>
  queryOptions({
    queryKey: queryKeys.session(),
    queryFn: ({ signal }) => apiGet<SessionState>("/api/session", signal),
    staleTime: 5 * 60_000,
    // The basket can change in another tab
    refetchOnWindowFocus: true,
  });
