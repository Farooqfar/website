"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Container from "@/components/ui/Container";
import { siteConfig } from "@/config/site";
import type { PublicAnnouncement } from "@/lib/content/service";

// Navy bar above the header (Figma node 4006:3).
// Left: brands stocked. Centre: offers from the admin (Content), which slide
// in from the side they come from. They move on by themselves every 6
// seconds; hovering or focusing the bar pauses them, and using the arrows
// stops the timer. Right: help links. On small screens only the offer shows.

const INTERVAL = 6000;

export default function AnnouncementBar({ messages }: { messages: PublicAnnouncement[] }) {
  const { brands, helpLinks } = siteConfig.announcement;
  const [{ index, previous, direction }, setState] = useState({ index: 0, previous: -1, direction: 1 as 1 | -1 });
  const [paused, setPaused] = useState(false);
  const [manual, setManual] = useState(false);
  const count = messages.length;
  const timer = useRef<number | undefined>(undefined);

  const step = (dir: 1 | -1) =>
    setState((s) => ({ index: (s.index + dir + count) % count, previous: s.index, direction: dir }));

  // Autoplay, unless the visitor paused it, took over with the arrows, or
  // prefers less motion
  useEffect(() => {
    if (count < 2 || paused || manual) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = window.setInterval(() => {
      if (!document.hidden) step(1);
    }, INTERVAL);
    return () => window.clearInterval(timer.current);
    // step only reads count, which is a dependency
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, paused, manual]);

  if (count === 0) return null;
  // The admin can remove messages while a page is open: stay in range
  const message = messages[index % count];
  const leaving = previous >= 0 && previous !== index && previous < count ? messages[previous] : null;
  const enter = direction === 1 ? "animate-[offer-in-next_0.5s_cubic-bezier(0.22,1,0.36,1)_0.16s_both]" : "animate-[offer-in-prev_0.5s_cubic-bezier(0.22,1,0.36,1)_0.16s_both]";
  const exit = direction === 1 ? "animate-[offer-out-next_0.3s_cubic-bezier(0.22,1,0.36,1)_both]" : "animate-[offer-out-prev_0.3s_cubic-bezier(0.22,1,0.36,1)_both]";

  return (
    <div
      className="bg-navy text-xs/[1.4] font-medium text-white"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Container className="flex h-9 items-center justify-between gap-6">
        <p className="hidden w-90 shrink-0 text-white/72 lg:block">{brands}</p>

        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="Offers"
          className="flex min-w-0 flex-1 items-center justify-center gap-4"
        >
          {count > 1 && (
            <button
              type="button"
              onClick={() => {
                setManual(true);
                step(-1);
              }}
              aria-label="Previous offer"
              className="-m-1 grid size-6 shrink-0 place-items-center opacity-90 transition-[opacity,transform] hover:-translate-x-0.5 hover:opacity-100"
            >
              <Image src="/icons/chevron-left.svg" alt="" width={16} height={16} />
            </button>
          )}

          <div className="relative grid min-w-0 overflow-hidden">
            {leaving && (
              <p key={`out-${previous}-${index}`} aria-hidden="true" className={`col-start-1 row-start-1 flex min-w-0 items-center justify-center gap-2 whitespace-nowrap ${exit}`}>
                <span className="truncate">{leaving.text}</span>
                <span className="shrink-0 font-semibold underline decoration-from-font underline-offset-2">{leaving.link.label}</span>
              </p>
            )}
            <p
              key={`in-${index}`}
              aria-live={manual ? "polite" : "off"}
              className={`col-start-1 row-start-1 flex min-w-0 items-center justify-center gap-2 whitespace-nowrap ${leaving ? enter : ""}`}
            >
              <span className="truncate">{message.text}</span>
              <Link
                href={message.link.href}
                className="shrink-0 font-semibold underline decoration-from-font underline-offset-2 hover:decoration-2"
              >
                {message.link.label}
              </Link>
            </p>
          </div>

          {count > 1 && (
            <button
              type="button"
              onClick={() => {
                setManual(true);
                step(1);
              }}
              aria-label="Next offer"
              className="-m-1 grid size-6 shrink-0 place-items-center opacity-90 transition-[opacity,transform] hover:translate-x-0.5 hover:opacity-100"
            >
              <Image src="/icons/chevron-right.svg" alt="" width={16} height={16} />
            </button>
          )}
        </div>

        <nav
          aria-label="Help"
          className="hidden w-90 shrink-0 items-center justify-end gap-6 text-white/72 lg:flex"
        >
          {helpLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </Container>
    </div>
  );
}
