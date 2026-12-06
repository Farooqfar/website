"use client";

import { useRef, useState } from "react";
import ProductCard from "@/components/shop/ProductCard";
import Icon from "@/components/ui/Icon";
import { Flip, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import type { MadeToOrderRange } from "@/lib/catalog/types";

const PAGE = 8;

// Products a specification can start from, filtered by collection. Each card
// opens its product page. Filtering and "Show more" are animated with GSAP
// Flip: cards that stay slide to their new place and new ones rise in. With
// reduced motion the grid simply changes.
export default function RangeGrid({ range, specHref = "#spec" }: { range: MadeToOrderRange; specHref?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const [active, setActive] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const changed = useRef(false);

  const filtered = active === "all" ? range.products : range.products.filter((p) => p.collectionSlug === active);
  const visible = filtered.slice(0, limit);
  const remaining = filtered.length - visible.length;

  const capture = () => {
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    flipState.current = Flip.getState(ref.current.children);
  };

  const choose = (slug: string) => {
    if (slug === active) return;
    changed.current = true;
    capture();
    setActive(slug);
    setLimit(PAGE);
  };

  const showMore = () => {
    changed.current = true;
    capture();
    setLimit((l) => l + PAGE);
  };

  useGSAP(
    () => {
      if (!changed.current || !ref.current) return;
      changed.current = false;
      // The grid changed height, so scroll-triggered reveals further down
      // the page need measuring again
      const state = flipState.current;
      flipState.current = null;
      if (!state) {
        ScrollTrigger.refresh();
        return;
      }
      Flip.from(state, {
        targets: ref.current.children,
        duration: 0.55,
        ease: "power3.inOut",
        onComplete: () => ScrollTrigger.refresh(),
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { autoAlpha: 0, y: 24 },
            { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.04, delay: 0.1 },
          ),
      });
    },
    { scope: ref, dependencies: [active, limit] },
  );

  const groups = [{ slug: "all", name: "All", count: range.products.length }, ...range.collections];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {range.collections.length > 1 && (
          <div role="group" aria-label="Filter by collection" className="flex flex-wrap gap-2">
            {groups.map((g) => {
              const on = g.slug === active;
              return (
                <button
                  key={g.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(g.slug)}
                  className={`inline-flex h-10 items-center gap-2 border px-4 text-[13px] font-medium transition-[background-color,border-color,color] duration-200 ${
                    on ? "border-navy bg-navy text-white" : "border-[#d5dbe4] bg-white text-navy hover:border-navy"
                  }`}
                >
                  {g.name}
                  <span className={`text-xs tabular-nums ${on ? "text-white/70" : "text-muted"}`}>{g.count}</span>
                </button>
              );
            })}
          </div>
        )}
        <p aria-live="polite" className="text-sm text-muted tabular-nums">
          Showing {visible.length} of {filtered.length} {filtered.length === 1 ? "product" : "products"}
        </p>
      </div>

      <ul ref={ref} className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {visible.map((p) => (
          <li key={p.slug} data-flip-id={p.slug}>
            <ProductCard product={p} />
          </li>
        ))}
        {remaining === 0 && (
          <li key="custom" data-flip-id="custom">
            <a
              href={specHref}
              className="group flex aspect-[3/4] flex-col justify-end border border-dashed border-[#c3cedd] p-5 transition-colors duration-300 hover:border-navy hover:bg-[#f6f8fb] sm:p-6"
            >
              <span className="grid size-11 place-items-center bg-[#eef2f7] text-navy transition-transform duration-300 group-hover:-translate-y-1">
                <Icon name="pen" size={20} />
              </span>
              <span className="mt-5 text-base/6 font-normal text-navy">Something else?</span>
              <span className="mt-1 text-[13px]/5 text-muted">Describe it in the specification form and we&apos;ll match it.</span>
            </a>
          </li>
        )}
      </ul>

      {remaining > 0 && (
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={showMore}
            className="group inline-flex h-12 items-center gap-2.5 border border-navy px-7 text-sm font-semibold text-navy transition-colors duration-200 hover:bg-navy hover:text-white active:translate-y-px"
          >
            Show more products
            <span className="text-xs font-medium tabular-nums opacity-70">{remaining} more</span>
            <Icon name="chevronDown" size={16} className="transition-transform duration-300 group-hover:translate-y-0.5" />
          </button>
        </div>
      )}
    </div>
  );
}
