"use client";

import { useRef, useState, type ReactNode } from "react";
import Select from "@/components/ui/Select";
import { COLLECTION_SORTS, collectionSortLabels, type CollectionSort } from "@/lib/catalog/query";
import type { Collection } from "@/lib/catalog/types";
import { Flip, useGSAP } from "@/lib/gsap";

// "Select a Category" block on the category page. Sorting reorders the
// cards in place and GSAP Flip animates each card to its new spot.
// The cards themselves are server-rendered and passed in by slug.
export default function CollectionGrid({
  title,
  description,
  collections,
  cards,
}: {
  title: ReactNode;
  description: string;
  collections: Collection[];
  cards: Record<string, ReactNode>;
}) {
  const [sort, setSort] = useState<CollectionSort>("popularity");
  const grid = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const sorted =
    sort === "name" ? [...collections].sort((a, b) => a.name.localeCompare(b.name)) : collections;

  useGSAP(
    () => {
      const state = flipState.current;
      if (!state) return;
      flipState.current = null;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      Flip.from(state, { duration: 0.7, ease: "power3.inOut", stagger: 0.03, absolute: false });
    },
    { dependencies: [sort], scope: grid },
  );

  const changeSort = (next: CollectionSort) => {
    if (grid.current) flipState.current = Flip.getState(grid.current.querySelectorAll("[data-flip]"));
    setSort(next);
  };

  return (
    <section aria-labelledby="collections-heading">
      <div className="flex flex-col gap-5 border-b border-gray-100 pb-5 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
        <div className="max-w-[550px]">
          <h2 id="collections-heading" className="text-[22px]/[1.3] font-semibold text-navy">
            {title}
          </h2>
          <p className="mt-1 text-sm/5 text-gray-600">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-4 sm:pt-4">
          <p className="text-xs text-gray-600">
            {collections.length} sub-collection{collections.length === 1 ? "" : "s"}
          </p>
          <Select
            aria-label="Sort collections"
            prefix="Sort:"
            prefixWidth="2.1rem"
            value={sort}
            onChange={(e) => changeSort(e.target.value as CollectionSort)}
            wrapperClassName="w-41.5 text-xs"
            className="h-7.5 text-xs"
          >
            {COLLECTION_SORTS.map((s) => (
              <option key={s} value={s}>
                {collectionSortLabels[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div
        ref={grid}
        className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-12.5"
      >
        {sorted.map((c) => (
          <div key={c.slug} data-flip data-flip-id={c.slug} data-reveal>
            {cards[c.slug]}
          </div>
        ))}
      </div>
    </section>
  );
}
