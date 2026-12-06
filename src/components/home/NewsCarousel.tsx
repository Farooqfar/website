"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import Icon from "@/components/ui/Icon";

type NewsItem = { tag: string; text: string; href: string; image: { src: string; alt: string } };

// The "New" cards on the hero photo. A row that scrolls sideways with snap
// points: swipe on touch, drag with a mouse, Tab through the links. On the
// desktop hero the next card peeks in from the edge; clicking a card that is
// only partly in view slides it into place instead of following its link.
export default function NewsCarousel({ items, variant }: { items: NewsItem[]; variant: "glass" | "solid" }) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = track.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) {
      d.moved = true;
      el.style.scrollSnapType = "none";
      el.scrollLeft = d.left - dx;
    }
  };

  const endDrag = () => {
    const el = track.current;
    if (!el || !drag.current) return;
    el.style.scrollSnapType = "";
    // Let snapping settle on the nearest card
    const [card, next] = Array.from(el.children) as HTMLElement[];
    if (card && drag.current.moved) {
      // Card width plus the gap (the desktop hero scales both)
      const step = next ? next.offsetLeft - card.offsetLeft : card.offsetWidth + 24;
      el.scrollTo({ left: Math.round(el.scrollLeft / step) * step, behavior: "smooth" });
    }
    setTimeout(() => (drag.current = null), 0);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const el = track.current;
    const card = (e.target as HTMLElement).closest<HTMLElement>("[data-news-card]");
    if (!el || !card) return;
    const box = el.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    if (cardBox.left < box.left - 2 || cardBox.right > box.right + 2) {
      e.preventDefault();
      el.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
    }
  };

  const glass = variant === "glass";

  return (
    <div
      ref={track}
      role="region"
      aria-label="News from A&N"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
      onClickCapture={onClickCapture}
      data-news-track
      className="flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item, i) => (
        <article
          key={item.href}
          data-news-card
          data-hero-card={i}
          data-enter
          className={`group relative flex w-[280px] shrink-0 snap-start flex-col p-5 sm:w-80 sm:p-6 ${
            glass
              ? "rounded-xl bg-white/70 shadow-[0_18px_40px_-20px_rgb(2_12_27/0.6)] ring-1 ring-white/50 backdrop-blur-md"
              : "rounded-xl bg-surface"
          }`}
        >
          <div data-news-media className="relative h-36 overflow-hidden sm:h-44">
            <Image
              src={item.image.src}
              alt={item.image.alt}
              fill
              sizes="272px"
              draggable={false}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            />
            <span data-news-tag className="absolute top-0 left-0 bg-navy px-2.5 py-1 text-[11px]/4 font-bold tracking-[0.08em] text-white uppercase">
              {item.tag}
            </span>
          </div>
          <p data-news-text className="mt-5 line-clamp-3 text-[15px]/6 font-normal text-[#1e293b] sm:mt-6">{item.text}</p>
          <Link
            href={item.href}
            draggable={false}
            data-news-more
            className="mt-5 ml-auto inline-flex h-7 items-center gap-2 bg-navy px-5 text-[11px]/4 font-normal tracking-[0.08em] text-white uppercase transition-colors duration-200 group-hover:bg-navy-hover after:absolute after:inset-0"
          >
            More
            <Icon name="chevronRight" size={12} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            <span className="sr-only">: {item.text}</span>
          </Link>
        </article>
      ))}
    </div>
  );
}
