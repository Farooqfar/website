"use client";

import { useEffect, useState } from "react";
import { useProductList, type FixedFilters } from "@/hooks/useProductList";
import { useSession } from "@/hooks/useShop";
import { formatPrice } from "@/lib/format";

const STEP = 0.05;
const toMoney = (n: number) => Math.round(n * 100) / 100;

// Price filter from the product list design: a slider with a handle for
// each end, plus MIN and MAX boxes. Changes go into the URL (and so into
// the product query) once you let go or stop typing.
export default function PriceRange({ fixed }: { fixed: FixedFilters }) {
  const { query, navigate, data } = useProductList(fixed);
  // Catalogue prices are filtered ex. VAT; say so when the shopper has
  // chosen to see prices with VAT on the cards
  const { data: session } = useSession();
  const showsVat = session?.preferences.vat === "inc";
  const floor = data?.priceBounds.min ?? 0;
  const ceil = data?.priceBounds.max ?? 0;
  const selected: [number, number] = [query.min ?? floor, query.max ?? ceil];
  // A new key resets the local state, so the slider follows the URL when it
  // changes elsewhere (back button, "Clear filters")
  return (
    <PriceRangeControl
      key={`${selected[0]}-${selected[1]}-${floor}-${ceil}`}
      selected={selected}
      floor={floor}
      ceil={ceil}
      ready={!!data && ceil > floor}
      showsVat={showsVat}
      onCommit={(min, max) => navigate({ min, max }, { replace: true })}
    />
  );
}

function PriceRangeControl({
  selected,
  floor,
  ceil,
  ready,
  showsVat,
  onCommit,
}: {
  selected: [number, number];
  floor: number;
  ceil: number;
  ready: boolean;
  showsVat: boolean;
  onCommit: (min: number | undefined, max: number | undefined) => void;
}) {
  const [range, setRange] = useState(selected);
  const [draft, setDraft] = useState({ min: selected[0].toFixed(2), max: selected[1].toFixed(2) });

  // Commit after the value settles
  useEffect(() => {
    if (range[0] === selected[0] && range[1] === selected[1]) return;
    const timer = window.setTimeout(() => {
      onCommit(range[0] <= floor ? undefined : toMoney(range[0]), range[1] >= ceil ? undefined : toMoney(range[1]));
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const span = Math.max(ceil - floor, STEP);
  const left = ((range[0] - floor) / span) * 100;
  const right = ((range[1] - floor) / span) * 100;

  const commitDraft = (which: "min" | "max") => {
    const value = Number.parseFloat(draft[which]);
    if (!Number.isFinite(value)) {
      setDraft((d) => ({ ...d, [which]: range[which === "min" ? 0 : 1].toFixed(2) }));
      return;
    }
    const clamped = Math.min(Math.max(value, floor), ceil);
    const next: [number, number] = which === "min" ? [Math.min(clamped, range[1]), range[1]] : [range[0], Math.max(clamped, range[0])];
    setRange(next);
    setDraft({ min: next[0].toFixed(2), max: next[1].toFixed(2) });
  };

  return (
    <fieldset disabled={!ready} className="min-w-0">
      <legend className="sr-only">Price range, excluding VAT</legend>
      <div className="flex items-center justify-between">
        <p className="text-[11px]/4 font-semibold tracking-[0.08em] text-gray-600 uppercase">Price range</p>
        <p className="text-[11px]/4 text-navy tabular-nums">
          {ready ? `${formatPrice(range[0])} – ${formatPrice(range[1])}` : "–"}
        </p>
      </div>

      <div className="relative mt-5 h-4">
        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-gray-200" />
        <div
          className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-navy"
          style={{ left: `${left}%`, right: `${100 - right}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={floor}
          max={ceil}
          step={STEP}
          value={range[0]}
          onChange={(e) => {
            const v = Math.min(Number(e.target.value), range[1] - STEP);
            setRange([v, range[1]]);
            setDraft((d) => ({ ...d, min: v.toFixed(2) }));
          }}
          className="range-thumb absolute inset-0 h-4 w-full"
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={floor}
          max={ceil}
          step={STEP}
          value={range[1]}
          onChange={(e) => {
            const v = Math.max(Number(e.target.value), range[0] + STEP);
            setRange([range[0], v]);
            setDraft((d) => ({ ...d, max: v.toFixed(2) }));
          }}
          className="range-thumb absolute inset-0 h-4 w-full"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {(["min", "max"] as const).map((which) => (
          <label key={which} className="block border border-gray-200 px-2.5 py-2 focus-within:border-navy">
            <span className="block text-[9px]/3 tracking-[0.06em] text-gray-500 uppercase">{which}</span>
            <span className="mt-1 flex items-center gap-1.5 text-xs text-black">
              <span className="text-gray-500">£</span>
              <input
                inputMode="decimal"
                value={draft[which]}
                onChange={(e) => setDraft((d) => ({ ...d, [which]: e.target.value.replace(/[^\d.]/g, "") }))}
                onBlur={() => commitDraft(which)}
                onKeyDown={(e) => e.key === "Enter" && commitDraft(which)}
                aria-label={`${which === "min" ? "Minimum" : "Maximum"} price in pounds`}
                className="w-full min-w-0 bg-transparent tabular-nums outline-none"
              />
            </span>
          </label>
        ))}
      </div>
      {showsVat && <p className="mt-2 text-[11px]/4 text-gray-500">Filter prices exclude VAT</p>}
    </fieldset>
  );
}
