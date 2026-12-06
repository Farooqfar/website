"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

type Person = { name: string; quote: string; image: string };

const INTERVAL_MS = 5000;

// The reviews carousel from the homepage design. Every 5 seconds the next
// customer moves into the large portrait: the one before steps down to the
// small photo on the left, and the next three wait under the quote.
// Hover, keyboard focus or the pause button stops it, and so does a hidden
// tab. With reduced motion it starts paused and changes without movement.
// Clicking a small photo shows that review.
export default function ReviewCarousel({ items }: { items: readonly Person[] }) {
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false); // hover or focus inside
  const [still, setStill] = useState(false); // prefers-reduced-motion
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setStill(query.matches);
      if (query.matches) setPaused(true);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  const running = !paused && !hold && count > 1;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % count);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [running, count, index]);

  const at = (offset: number) => items[(index + offset + count) % count];
  const featured = at(0);
  const previous = at(-1);
  const next = [1, 2, 3].filter((n) => n < count - 1 || count <= 2).map((n) => ({ n, person: at(n) }));
  const enter = still ? "" : "review-enter";

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Customer reviews"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node)) setHold(false);
      }}
      className="mx-auto mt-12 flex max-w-[1000px] flex-col items-center gap-8 lg:mt-14 lg:flex-row lg:items-end lg:justify-center lg:gap-10"
    >
      {/* Portraits: the one before, small, and the featured one */}
      <div className="flex shrink-0 items-end gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setIndex((i) => (i - 1 + count) % count)}
          aria-label={`Show the review from ${previous.name}`}
          className="group relative aspect-[128/170] w-20 shrink-0 overflow-hidden bg-surface sm:w-28 lg:w-32"
        >
          <Image key={previous.image} src={previous.image} alt="" fill sizes="128px" className={`object-cover transition-transform duration-500 group-hover:scale-[1.04] ${enter}`} />
        </button>
        <div className="relative aspect-[288/403] w-[min(58vw,240px)] shrink-0 overflow-hidden bg-surface shadow-[0_22px_40px_-22px_rgb(11_42_91/0.45)] sm:w-[260px] lg:w-[288px]">
          <Image key={featured.image} src={featured.image} alt="" fill sizes="(min-width: 1024px) 288px, 260px" className={`object-cover ${enter}`} />
        </div>
      </div>

      {/* The quote, then the next three customers */}
      <div className="flex w-full max-w-[400px] flex-col lg:h-[403px] lg:w-[380px]">
        <figure key={featured.name} aria-live={running ? "off" : "polite"} className={enter ? "review-text-enter" : ""}>
          <div className="flex gap-1.5 text-[#fbbf24]" role="img" aria-label="5 out of 5 stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Icon key={i} name="star" size={15} />
            ))}
          </div>
          <blockquote className="mt-5 text-base/[28px] font-light text-[#626875] sm:text-[17px]/[28px]">
            <p>{featured.quote}</p>
          </blockquote>
          <span aria-hidden="true" className="mt-6 block h-[2.5px] w-10 bg-[#fbbf24]" />
          <figcaption className="mt-5 text-[15px]/6 font-semibold text-navy sm:text-base">{featured.name}</figcaption>
        </figure>

        <div className="mt-8 flex items-end justify-between gap-4 lg:mt-auto">
          <ul className="flex gap-3 sm:gap-4" aria-label="More reviews">
            {next.map(({ n, person }) => (
              <li key={person.image}>
                <button
                  type="button"
                  onClick={() => setIndex((i) => (i + n) % count)}
                  aria-label={`Show the review from ${person.name}`}
                  className="group relative block aspect-[96/128] w-16 overflow-hidden bg-surface sm:w-20 lg:w-24"
                >
                  <Image src={person.image} alt="" fill sizes="96px" className={`object-cover transition-transform duration-500 group-hover:scale-[1.05] ${enter}`} />
                </button>
              </li>
            ))}
          </ul>
          {count > 1 && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play the reviews" : "Pause the reviews"}
              aria-pressed={paused}
              className="grid size-9 shrink-0 place-items-center border border-[#e2e6ec] text-[#9aa6b6] transition-colors hover:border-navy hover:text-navy"
            >
              <Icon name={paused ? "play" : "pause"} size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
