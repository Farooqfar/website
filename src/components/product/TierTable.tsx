"use client";

import { useRef } from "react";
import { tierFor, tierLabel, withVat } from "@/lib/catalog/pricing";
import type { PriceTier } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";
import { gsap, useGSAP } from "@/lib/gsap";

// "Volume pricing" row from the product page design. The grey highlight
// slides to the tier that matches the quantity, and the navy bar under it
// shows how far into that tier the quantity is. Clicking a tier jumps the
// quantity to its start.
export default function TierTable({
  tiers,
  quantity,
  minOrder,
  inc,
  onPick,
}: {
  tiers: PriceTier[];
  quantity: number;
  minOrder: number;
  inc: boolean;
  onPick: (quantity: number) => void;
}) {
  const active = tierFor(tiers, quantity);
  const activeIndex = tiers.indexOf(active);
  const root = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const progress =
    active.max === null ? 1 : Math.min(1, Math.max(0.08, (quantity - active.min + 1) / (active.max - active.min + 1)));

  useGSAP(
    () => {
      const cell = root.current?.querySelectorAll<HTMLElement>("[data-tier]")[activeIndex];
      if (!cell || !highlight.current || !bar.current) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = !placed.current || reduce ? 0 : 0.45;
      placed.current = true;
      gsap.to(highlight.current, {
        x: cell.offsetLeft,
        width: cell.offsetWidth,
        duration,
        ease: "power3.out",
      });
      gsap.to(bar.current, {
        x: cell.offsetLeft,
        width: cell.offsetWidth * progress,
        duration,
        ease: "power3.out",
      });
    },
    { dependencies: [activeIndex, progress], scope: root },
  );

  return (
    <div ref={root} className="relative grid grid-cols-5 border border-gray-200" role="group" aria-label="Volume pricing">
      <span ref={highlight} aria-hidden="true" className="absolute inset-y-0 left-0 w-0 bg-gray-100" />
      <span ref={bar} aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 w-0 bg-navy" />
      {tiers.map((t, i) => {
        const isActive = i === activeIndex;
        const start = Math.max(t.min, minOrder);
        const reachable = t.max === null || t.max >= minOrder;
        return (
          <button
            key={t.min}
            type="button"
            data-tier
            disabled={!reachable}
            onClick={() => onPick(start)}
            aria-pressed={isActive}
            aria-label={`${tierLabel(t)}: ${formatPrice(inc ? withVat(t.price) : t.price)} each${isActive ? ", current price" : ""}`}
            className={`relative py-3 text-center transition-colors ${i > 0 ? "border-l border-gray-200" : ""} ${
              reachable ? "hover:bg-gray-50/60" : ""
            }`}
          >
            <span className={`block text-xs/4 ${isActive ? "text-gray-700" : "text-gray-500"}`}>{tierLabel(t)}</span>
            <span className="mt-1 block text-[13px]/4 font-semibold text-black tabular-nums">
              {formatPrice(inc ? withVat(t.price) : t.price)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
