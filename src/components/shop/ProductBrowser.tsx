"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLenis } from "lenis/react";
import Reveal from "@/components/motion/Reveal";
import Pagination from "@/components/shop/Pagination";
import ProductCard from "@/components/shop/ProductCard";
import ProductGridSkeleton from "@/components/shop/ProductGridSkeleton";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { useProductList, type FixedFilters } from "@/hooks/useProductList";
import { PRODUCT_SORTS, productSortLabels, type ProductSort } from "@/lib/catalog/query";
import { productListQuery } from "@/lib/query/options";

// Product grid with its count, sort, pagination and empty/error states.
// Data comes from TanStack Query: the first page is prefetched on the
// server and hydrated; later pages come from GET /api/products and stay
// cached, and the next page is prefetched before it's needed.
export default function ProductBrowser({ fixed }: { fixed: FixedFilters }) {
  const { query, navigate, data, error, isPending, isPlaceholderData, isFetching, refetch } = useProductList(fixed);
  const queryClient = useQueryClient();
  const lenis = useLenis();
  const top = useRef<HTMLDivElement>(null);

  const prefetch = (page: number) => queryClient.prefetchQuery(productListQuery({ ...query, page }));

  // Warm the next page as soon as this one is showing
  useEffect(() => {
    if (data && data.page < data.pageCount) {
      queryClient.prefetchQuery(productListQuery({ ...query, page: data.page + 1 }));
    }
  }, [data, query, queryClient]);

  const goToPage = (page: number) => {
    navigate({ page });
    const el = top.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis) lenis.scrollTo(el, { offset: -24, immediate: reduce, duration: 0.9 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  if (isPending) return <ProductGridSkeleton />;

  if (error && !data) {
    return (
      <div role="alert" className="border border-gray-200 px-6 py-12 text-center">
        <p className="text-base font-semibold text-black">We couldn&apos;t load these products</p>
        <p className="mt-2 text-sm text-gray-600">{error.message}</p>
        <Button variant="outline" size="md" className="mt-6" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (!data) return null;
  const filtered = query.min !== undefined || query.max !== undefined || !!query.q || !!query.view;

  return (
    <div ref={top} className="scroll-mt-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 sm:justify-end sm:gap-6">
        {query.q && (
          <p className="mr-auto text-sm text-gray-700">
            Results for <span className="font-semibold text-black">“{query.q}”</span>
          </p>
        )}
        <p className="text-xs text-gray-500" aria-live="polite">
          {data.total} {data.total === 1 ? "product" : "products"}
        </p>
        <Select
          aria-label="Sort products"
          prefix="Sort:"
          prefixWidth="2.1rem"
          value={query.sort}
          onChange={(e) => navigate({ sort: e.target.value as ProductSort })}
          wrapperClassName="w-46.5 text-xs"
          className="h-9.5 text-xs"
        >
          {PRODUCT_SORTS.map((s) => (
            <option key={s} value={s}>
              {productSortLabels[s]}
            </option>
          ))}
        </Select>
      </div>

      {data.items.length === 0 ? (
        <div className="border border-gray-200 px-6 py-16 text-center">
          <p className="text-base font-semibold text-black">No products match these filters</p>
          <p className="mt-2 text-sm text-gray-600">Try a wider price range or clear the filters.</p>
          {filtered && (
            <Button
              variant="outline"
              size="md"
              className="mt-6"
              onClick={() => navigate({ min: undefined, max: undefined, q: undefined, view: undefined })}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <Reveal
          replayKey={data.items.map((p) => p.slug).join()}
          aria-busy={isFetching}
          className={`grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity duration-300 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-12.5 ${
            isPlaceholderData ? "opacity-60" : ""
          }`}
        >
          {data.items.map((p, i) => (
            <div key={p.slug} data-reveal>
              <ProductCard product={p} sizes={i < 3 ? "(min-width: 1024px) 24vw, 45vw" : undefined} />
            </div>
          ))}
        </Reveal>
      )}

      <div className="mt-16 lg:mt-20">
        <Pagination page={data.page} pageCount={data.pageCount} onChange={goToPage} onIntent={prefetch} />
      </div>
    </div>
  );
}
