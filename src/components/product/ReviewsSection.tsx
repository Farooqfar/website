import { HydrationBoundary } from "@tanstack/react-query";
import ProductReviews from "@/components/product/ProductReviews";
import { getReviews } from "@/lib/catalog/service";
import { REVIEWS_FIRST_PAGE } from "@/lib/catalog/query";
import type { Product } from "@/lib/catalog/types";
import { dehydrate } from "@/lib/query/hydrate";
import { cacheTags, queryKeys } from "@/lib/query/keys";

// Prefetches the first three reviews (default filter and sort) in the shape
// useInfiniteQuery expects, then hands over to the client list.
export default async function ReviewsSection({ product }: { product: Product }) {
  const first = await getReviews(product.slug, { filter: "all", sort: "recent", offset: 0, limit: REVIEWS_FIRST_PAGE });
  const state = await dehydrate(
    [{ queryKey: queryKeys.reviews(product.slug, "all", "recent"), data: { pages: [first], pageParams: [0] } }],
    { tags: [cacheTags.reviews(product.slug)] },
  );
  return (
    <HydrationBoundary state={state}>
      <ProductReviews slug={product.slug} productName={product.name} rating={product.rating} />
    </HydrationBoundary>
  );
}
