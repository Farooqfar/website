"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import MaskIcon from "@/components/ui/MaskIcon";
import type { Industry } from "@/lib/content/industries";
import styles from "./IndustryCards.module.css";

// The twelve sectors. Resting the pointer on a sector opens a floating card
// over its row: the row takes the sector's tint and the products that
// sector buys grow out below it. If the screen has no room below, the card
// grows upwards instead, so it never runs off the screen. Moving away folds
// it back. Nothing in the grid moves while the pointer travels across it.
//
// Touch: a tap opens or closes a sector; a tap outside closes it.
// Keyboard: Tab onto a sector opens it, Escape closes it.
// The motion is plain CSS (IndustryCards.module.css) and is switched off for
// reduced motion.

const tints: Record<Industry["tint"], string> = {
  blue: "from-[#e8f0fb] to-[#f4f8fd]",
  green: "from-[#e3f1ec] to-[#f2f8f5]",
  sand: "from-[#fbeee0] to-[#fdf7f0]",
};

const OPEN_DELAY = 90; // a pointer passing over doesn't open a card
const CLOSE_DELAY = 140;
const CLOSE_MS = 300; // how long a closing card stays above its neighbours

export default function IndustryCards({ industries }: { industries: Industry[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [upwards, setUpwards] = useState<Record<string, boolean>>({});
  const openRef = useRef<string | null>(null); // the open card, for the timers
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const closingTimer = useRef<number | undefined>(undefined);
  const lastPointer = useRef<string>("");

  // Opens upwards when the card would run past the bottom of the screen and
  // there is more room above
  const opensUp = (slug: string) => {
    const li = ref.current?.querySelector<HTMLElement>(`[data-slug="${slug}"]`);
    const body = li?.querySelector<HTMLElement>("[data-body]");
    if (!li || !body) return false;
    const row = li.getBoundingClientRect();
    const below = window.innerHeight - row.top - 16;
    const above = row.bottom - 16;
    const need = row.height + body.scrollHeight;
    return need > below && above > below;
  };

  const change = (next: string | null) => {
    const prev = openRef.current;
    if (next === prev) return;
    openRef.current = next;
    if (next) {
      const up = opensUp(next);
      setUpwards((u) => (u[next] === up ? u : { ...u, [next]: up }));
    }
    if (prev) {
      setClosing(prev);
      window.clearTimeout(closingTimer.current);
      closingTimer.current = window.setTimeout(() => setClosing((c) => (c === prev ? null : c)), CLOSE_MS);
    }
    setOpen(next);
  };

  const clearTimers = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  };
  const openSoon = (slug: string) => {
    clearTimers();
    // Moving from one open card to the next swaps straight away
    openTimer.current = window.setTimeout(() => change(slug), openRef.current ? 0 : OPEN_DELAY);
  };
  const closeSoon = () => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => change(null), CLOSE_DELAY);
  };

  useEffect(
    () => () => {
      clearTimers();
      window.clearTimeout(closingTimer.current);
    },
    [],
  );

  // A tap outside the grid closes the open card
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) change(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  });

  return (
    <ul ref={ref} className="-mx-3 mt-10 grid gap-x-7 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
      {industries.map((industry) => {
        const isOpen = open === industry.slug;
        const panelId = `industry-${industry.slug}`;
        return (
          <li
            key={industry.slug}
            data-reveal
            data-slug={industry.slug}
            className={`relative ${isOpen ? "z-30" : closing === industry.slug ? "z-20" : ""}`}
            onPointerEnter={(e) => e.pointerType !== "touch" && openSoon(industry.slug)}
            onPointerLeave={(e) => e.pointerType !== "touch" && closeSoon()}
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) {
                clearTimers();
                change(industry.slug);
              }
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeSoon();
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && isOpen) {
                change(null);
                e.currentTarget.querySelector("button")?.focus();
              }
            }}
          >
            <button
              type="button"
              onPointerDown={(e) => (lastPointer.current = e.pointerType)}
              onClick={() => {
                clearTimers();
                // A mouse has already opened it on hover; a click keeps it open
                if (lastPointer.current === "mouse" || lastPointer.current === "pen") change(industry.slug);
                else change(isOpen ? null : industry.slug);
                lastPointer.current = "";
              }}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="group flex h-[84px] w-full items-center gap-4 px-3 text-left transition-colors duration-300 hover:bg-[#f5f7fa]"
            >
              <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-[#0b2d5b] transition-colors duration-300 group-hover:bg-navy group-hover:text-white">
                <MaskIcon src={industry.icon} size={20} />
              </span>
              <span className="max-w-[182px] flex-1 text-[15px]/5 text-[#0b2d5b]">{industry.name}</span>
              <PlusMinus />
            </button>

            <div className={styles.card} data-open={isOpen || undefined} data-dir={upwards[industry.slug] ? "up" : "down"}>
              <div
                aria-hidden="true"
                className={`${styles.head} flex h-[84px] shrink-0 items-center gap-4 bg-linear-to-b px-3 ${tints[industry.tint]}`}
              >
                <span className="grid size-11 shrink-0 place-items-center bg-navy text-white">
                  <MaskIcon src={industry.icon} size={20} />
                </span>
                <span className="max-w-[182px] flex-1 text-[15px]/5 font-semibold text-[#0b2d5b]">{industry.name}</span>
                <PlusMinus open />
              </div>

              <div className={styles.panel}>
                <div className={styles.clip}>
                  <div id={panelId} data-body className={styles.body}>
                    <ul className="space-y-1">
                      {industry.products.map((p, i) => (
                        <li key={p.label} className={styles.item} style={{ "--i": i } as React.CSSProperties}>
                          <Link
                            href={p.href}
                            className="group/l flex h-10 items-center justify-between gap-3 bg-[#f5f7fa] px-3.5 text-[13px]/4 font-semibold text-[#0b2d5b] transition-colors duration-200 hover:bg-navy hover:text-white"
                          >
                            {p.label}
                            <Icon
                              name="arrowRight"
                              size={15}
                              className="shrink-0 -translate-x-1 opacity-0 transition-[opacity,transform] duration-200 group-hover/l:translate-x-0 group-hover/l:opacity-100 group-focus-visible/l:translate-x-0 group-focus-visible/l:opacity-100"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className={`${styles.item} mt-3`} style={{ "--i": industry.products.length } as React.CSSProperties}>
                      <Link
                        href={`/industries/${industry.slug}`}
                        className="group/more inline-flex items-center gap-1.5 px-1 text-xs/5 font-semibold text-navy"
                      >
                        How we supply this sector
                        <Icon name="arrowRight" size={14} className="transition-transform duration-200 group-hover/more:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// A plus whose upright bar turns on hover; the open card shows a minus
function PlusMinus({ open = false }: { open?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative block size-4 shrink-0 text-[#64748b] transition-colors duration-300 group-hover:text-navy"
    >
      <span className="absolute top-1/2 left-0.5 h-[1.5px] w-3 -translate-y-1/2 bg-current" />
      <span
        className={`absolute top-0.5 left-1/2 h-3 w-[1.5px] -translate-x-1/2 bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "scale-y-0 rotate-90" : "group-hover:rotate-90"
        }`}
      />
    </span>
  );
}
