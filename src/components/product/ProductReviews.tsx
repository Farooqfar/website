"use client";

import { useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import Reveal from "@/components/motion/Reveal";
import WriteReviewButton from "@/components/product/WriteReviewButton";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Stars from "@/components/ui/Stars";
import { REVIEW_SORTS, reviewSortLabels, type ReviewFilter, type ReviewSort } from "@/lib/catalog/query";
import type { RatingSummary } from "@/lib/catalog/types";
import { formatDate } from "@/lib/format";
import { gsap, useGSAP } from "@/lib/gsap";
import { reviewsQuery } from "@/lib/query/options";

const filters: { id: ReviewFilter; label: (total: number) => string }[] = [
  { id: "all", label: (total) => `All ${total}` },
  { id: "trade", label: () => "Trade buyers" },
  { id: "retail", label: () => "Retail" },
  { id: "photos", label: () => "With photos" },
];

// "Customer reviews" from the product page design. The first three come
// prefetched from the server; filters, sort and "Show all" load more through
// GET /api/products/:slug/reviews with useInfiniteQuery.
export default function ProductReviews({
  slug,
  productName,
  rating,
}: {
  slug: string;
  productName: string;
  rating: RatingSummary;
}) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [sort, setSort] = useState<ReviewSort>("recent");
  const { data, error, isPending, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useInfiniteQuery(
    reviewsQuery(slug, filter, sort),
  );
  const bars = useRef<HTMLDivElement>(null);

  // Rating bars grow when they scroll into view
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(bars.current?.querySelectorAll("[data-bar]") ?? [], {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1,
          ease: "power3.out",
          stagger: 0.08,
          scrollTrigger: { trigger: bars.current, start: "top 85%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: bars },
  );

  const reviews = data?.pages.flatMap((p) => p.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;
  const max = Math.max(...Object.values(rating.distribution), 1);

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-6 border-t border-gray-200 pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="reviews-heading" className="text-xl font-semibold text-black">
          Customer reviews
        </h2>
        <WriteReviewButton slug={slug} productName={productName} />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,368px)_minmax(0,1fr)] lg:gap-12">
        {/* Summary */}
        <div>
          <div className="flex items-center gap-3">
            <p className="text-[40px]/none font-bold text-black">{rating.average.toFixed(1)}</p>
            <div>
              <Stars rating={rating.average} size={18} />
              <p className="mt-1 text-xs text-gray-600">{rating.count} reviews</p>
            </div>
          </div>
          <div ref={bars} className="mt-6 space-y-1.5">
            {([5, 4, 3, 2, 1] as const).map((star) => (
              <div key={star} className="grid grid-cols-[40px_1fr_24px] items-center gap-3 text-xs text-gray-600">
                <span>{star} star</span>
                <span className="h-1.5 bg-gray-200">
                  <span
                    data-bar
                    className="block h-full bg-navy"
                    style={{ width: `${(rating.distribution[star] / max) * 100}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">{rating.distribution[star]}</span>
              </div>
            ))}
          </div>
          <p className="mt-5 max-w-64 text-xs/5 text-gray-500">
            Reviews are from verified buyers. Trade and retail reviews are shown together.
          </p>
        </div>

        {/* List */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filter reviews" className="flex flex-wrap gap-2">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`h-8 rounded-full border px-3.5 text-xs transition-colors ${
                    filter === f.id
                      ? "border-black bg-black text-white"
                      : "border-gray-300 text-gray-800 hover:border-black"
                  }`}
                >
                  {f.label(rating.count)}
                </button>
              ))}
            </div>
            <label className="relative flex items-center gap-1 text-xs text-gray-800">
              <span>Sort by:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as ReviewSort)}
                className="appearance-none bg-transparent pr-5 font-medium text-black"
              >
                {REVIEW_SORTS.map((s) => (
                  <option key={s} value={s}>
                    {reviewSortLabels[s]}
                  </option>
                ))}
              </select>
              <Icon name="chevronDown" size={14} className="pointer-events-none absolute right-0" />
            </label>
          </div>

          {isPending ? (
            <ul aria-hidden="true" className="mt-4 divide-y divide-gray-200 border-t border-gray-200">
              {[0, 1, 2].map((i) => (
                <li key={i} className="grid gap-3 py-5 sm:grid-cols-[114px_1fr]">
                  <div className="h-10 animate-pulse bg-gray-100" />
                  <div className="h-16 animate-pulse bg-gray-100" />
                </li>
              ))}
            </ul>
          ) : error && !data ? (
            <div role="alert" className="mt-4 border-t border-gray-200 py-8 text-sm text-gray-700">
              We couldn&apos;t load the reviews.{" "}
              <button type="button" onClick={() => refetch()} className="font-medium text-navy underline underline-offset-2">
                Try again
              </button>
            </div>
          ) : reviews.length === 0 ? (
            <p className="mt-4 border-t border-gray-200 py-8 text-sm text-gray-600">No reviews match this filter yet.</p>
          ) : (
            <Reveal
              as="ul"
              replayKey={reviews.map((r) => r.id).join()}
              aria-busy={isFetching}
              className="mt-4 divide-y divide-gray-200 border-t border-gray-200"
            >
              {reviews.map((r) => (
                <li key={r.id} data-reveal className="grid gap-3 py-5 sm:grid-cols-[114px_1fr] sm:gap-8">
                  <div className="text-xs/5">
                    <p className="text-[13px] font-semibold text-black">{r.author}</p>
                    <p className="text-gray-500">{r.buyerType === "trade" ? "Trade buyer" : "Retail customer"}</p>
                    {r.verified && (
                      <p className="flex items-center gap-1 text-navy">
                        <Icon name="check" size={14} />
                        Verified purchase
                      </p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <Stars rating={r.rating} size={13} />
                      <p className="text-xs text-gray-500">{formatDate(r.date)}</p>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-black">{r.title}</h3>
                    <p className="mt-1.5 text-[13px]/5 text-gray-700">{r.body}</p>
                    <p className="mt-2 text-xs text-gray-500">{r.detail}</p>
                  </div>
                </li>
              ))}
            </Reveal>
          )}

          {hasNextPage && (
            <div className="mt-2 border-t border-gray-200 pt-6">
              <Button variant="outline" size="md" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
                {data && data.pages.length === 1 ? `Show all ${total} reviews` : "Show more reviews"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
