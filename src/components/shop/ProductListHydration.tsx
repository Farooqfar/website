import type { ReactNode } from "react";
import { HydrationBoundary } from "@tanstack/react-query";
import { listProducts } from "@/lib/catalog/service";
import { parseProductListQuery } from "@/lib/catalog/query";
import { dehydrate } from "@/lib/query/hydrate";
import { cacheTags, queryKeys } from "@/lib/query/keys";
import type { FixedFilters } from "@/hooks/useProductList";

// Prefetches the product page the URL asks for and hands it to TanStack
// Query, so the grid and the price filter render with data straight away.
// Both read the same (cached) result, so wrapping each costs nothing extra.
export default async function ProductListHydration({
  searchParams,
  fixed,
  children,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  fixed: FixedFilters;
  children: ReactNode;
}) {
  const query = parseProductListQuery(await searchParams, fixed);
  const result = await listProducts(query);
  const state = await dehydrate([{ queryKey: queryKeys.productList(query), data: result }], {
    tags: [cacheTags.catalog],
  });
  return <HydrationBoundary state={state}>{children}</HydrationBoundary>;
}
