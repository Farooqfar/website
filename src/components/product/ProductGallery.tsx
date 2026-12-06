"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import Icon from "@/components/ui/Icon";
import type { Image as ProductImage } from "@/lib/catalog/types";
import { gsap, useGSAP } from "@/lib/gsap";

type Tab = "photos" | "3d";

// Gallery from the product page design: Photos / 3D view tabs, the colour on
// the right, the main photo with its "Made to order" tag, and thumbnails.
// The 3D view arrives with the Three.js work; until then its tab explains
// that instead of showing an empty frame.
export default function ProductGallery({
  images,
  colourLabel,
  madeToOrder,
}: {
  images: ProductImage[];
  colourLabel: string;
  madeToOrder: boolean;
}) {
  const [tab, setTab] = useState<Tab>("photos");
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);

  // Crossfade whenever the photo or tab changes
  useGSAP(
    () => {
      const el = stage.current?.querySelector("[data-stage-item]");
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(el, { autoAlpha: 0, scale: 1.02 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out" });
    },
    { dependencies: [index, tab], scope: stage },
  );

  // Hover zoom that follows the pointer (fine pointers only)
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !zoom.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    zoom.current.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  };

  const show = (i: number) => {
    setTab("photos");
    setIndex(i);
  };

  // Arrow keys move along the thumbnails
  const onThumbKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const count = images.length + 1;
    const next = e.key === "ArrowRight" ? (i + 1) % count : e.key === "ArrowLeft" ? (i - 1 + count) % count : -1;
    if (next < 0) return;
    e.preventDefault();
    thumbs.current[next]?.focus();
  };

  const current = images[index] ?? images[0];

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Product views" className="inline-flex border border-gray-200 bg-gray-50 p-1">
          {(
            [
              ["photos", "Photos"],
              ["3d", "3D view"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls="gallery-stage"
              onClick={() => setTab(value)}
              className={`inline-flex h-9 items-center gap-1.5 px-4 text-sm transition-colors ${
                tab === value ? "bg-white text-black shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-gray-600 hover:text-black"
              }`}
            >
              {value === "3d" && <Icon name="rotate3d" size={16} />}
              {label}
            </button>
          ))}
        </div>
        {colourLabel && <p className="text-sm text-gray-600">Colour: {colourLabel}</p>}
      </div>

      <div
        id="gallery-stage"
        ref={stage}
        role="tabpanel"
        className="relative mt-4 aspect-[4/5] overflow-hidden bg-[#ececf0]"
      >
        {tab === "photos" ? (
          <div
            data-stage-item
            className="group absolute inset-0 cursor-zoom-in"
            onPointerMove={onMove}
          >
            <div ref={zoom} className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.6]">
              <Image
                key={current.src}
                src={current.src}
                alt={current.alt}
                fill
                preload={index === 0}
                sizes="(min-width: 1024px) 53vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        ) : (
          <div data-stage-item className="absolute inset-0 grid place-items-center p-8 text-center">
            <div className="max-w-xs">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-white text-navy">
                <Icon name="rotate3d" size={28} />
              </span>
              <p className="mt-4 text-base font-semibold text-black">3D view is on its way</p>
              <p className="mt-1.5 text-sm/6 text-gray-600">
                You&apos;ll be able to turn this zip and zoom into the teeth here. For now, see the photos or request a
                sample.
              </p>
            </div>
          </div>
        )}
        {madeToOrder && tab === "photos" && (
          <span className="pointer-events-none absolute top-4 left-4 bg-white px-2.5 py-1.5 text-xs font-medium text-black">
            Made to order
          </span>
        )}
      </div>

      <ul className="mt-5 grid grid-cols-5 gap-2 sm:gap-3.5" aria-label="Choose a view">
        {images.map((img, i) => (
          <li key={img.src}>
            <button
              ref={(el) => {
                thumbs.current[i] = el;
              }}
              type="button"
              onClick={() => show(i)}
              onKeyDown={(e) => onThumbKey(e, i)}
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-current={tab === "photos" && index === i ? "true" : undefined}
              className={`relative block aspect-square w-full overflow-hidden border bg-[#fafafa] transition-colors ${
                tab === "photos" && index === i ? "border-2 border-navy" : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <Image src={img.src} alt="" fill sizes="(min-width: 1024px) 10vw, 18vw" className="object-cover" />
            </button>
          </li>
        ))}
        <li>
          <button
            ref={(el) => {
              thumbs.current[images.length] = el;
            }}
            type="button"
            onClick={() => setTab("3d")}
            onKeyDown={(e) => onThumbKey(e, images.length)}
            aria-current={tab === "3d" ? "true" : undefined}
            className={`grid aspect-square w-full place-content-center justify-items-center gap-1 border bg-[#f3f4f6] text-xs font-medium text-black transition-colors ${
              tab === "3d" ? "border-2 border-navy" : "border-gray-200 hover:border-gray-400"
            }`}
          >
            <Icon name="rotate3d" size={20} className="text-navy" />
            3D view
          </button>
        </li>
      </ul>
    </div>
  );
}
