"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useLenis } from "lenis/react";
import Icon from "@/components/ui/Icon";
import Stars from "@/components/ui/Stars";
import type { Product } from "@/lib/catalog/types";
import { gsap, useGSAP } from "@/lib/gsap";

type TabId = "description" | "specifications" | "delivery" | "reviews" | "faqs";

// Tabs under the buy box: Description, Specifications, Delivery & returns,
// Reviews (n), FAQs. The navy underline slides to the chosen tab.
export default function ProductTabs({ product }: { product: Product }) {
  const tabs: { id: TabId; label: string }[] = [
    { id: "description", label: "Description" },
    { id: "specifications", label: "Specifications" },
    { id: "delivery", label: "Delivery & returns" },
    { id: "reviews", label: `Reviews (${product.rating.count})` },
    { id: "faqs", label: "FAQs" },
  ];
  const [active, setActive] = useState<TabId>("description");
  const list = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const lenis = useLenis();

  useGSAP(
    () => {
      const tab = list.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
      if (!tab || !line.current) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(line.current, {
        x: tab.offsetLeft,
        width: tab.offsetWidth,
        duration: !placed.current || reduce ? 0 : 0.45,
        ease: "power3.out",
      });
      if (placed.current && panel.current && !reduce) {
        gsap.fromTo(panel.current, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" });
      }
      placed.current = true;
    },
    { dependencies: [active] },
  );

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = tabs[(i + delta + tabs.length) % tabs.length];
    setActive(next.id);
    list.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus();
  };

  const toReviews = () => {
    const el = document.getElementById("reviews");
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis) lenis.scrollTo(el, { offset: -24, immediate: reduce });
    else el.scrollIntoView();
  };

  return (
    <section className="mt-16 border-t border-gray-200 pt-6 lg:mt-20" aria-label="Product details">
      <div ref={list} role="tablist" aria-label="Product details" className="relative flex gap-7 overflow-x-auto border-b border-gray-200">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            data-tab={t.id}
            type="button"
            role="tab"
            aria-selected={active === t.id}
            aria-controls="product-tab-panel"
            tabIndex={active === t.id ? 0 : -1}
            onClick={() => setActive(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            data-press="off"
            className={`shrink-0 pb-3.5 text-[13px] transition-colors ${
              active === t.id ? "font-medium text-navy" : "text-gray-600 hover:text-black"
            }`}
          >
            {t.label}
          </button>
        ))}
        <span ref={line} aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 w-0 bg-navy" />
      </div>

      <div
        ref={panel}
        id="product-tab-panel"
        role="tabpanel"
        aria-labelledby={`tab-${active}`}
        tabIndex={0}
        className="max-w-[760px] py-6 text-sm/6 text-gray-700 outline-none"
      >
        {active === "description" &&
          product.description.map((p, i) => (
            <p key={i} className={i === 0 ? "" : "mt-4 text-gray-500"}>
              {p}
            </p>
          ))}

        {active === "specifications" && (
          <dl className="divide-y divide-gray-100 border-y border-gray-100">
            {product.specifications.map((s) => (
              <div key={s.label} className="grid grid-cols-[160px_1fr] gap-4 py-3">
                <dt className="font-medium text-black">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[160px_1fr] gap-4 py-3">
              <dt className="font-medium text-black">SKU</dt>
              <dd>{product.sku}</dd>
            </div>
          </dl>
        )}

        {active === "delivery" && (
          <ul className="space-y-3">
            {product.delivery.map((d) => (
              <li key={d} className="flex gap-3">
                <Icon name="check" size={18} className="mt-0.5 text-navy" />
                {d}
              </li>
            ))}
          </ul>
        )}

        {active === "reviews" && (
          <div className="flex flex-wrap items-center gap-4">
            <Stars rating={product.rating.average} size={16} />
            <p>
              <span className="font-semibold text-black">{product.rating.average.toFixed(1)} out of 5</span> from{" "}
              {product.rating.count} reviews.
            </p>
            <button type="button" onClick={toReviews} className="font-medium text-navy underline underline-offset-2 hover:text-black">
              Read the reviews
            </button>
          </div>
        )}

        {active === "faqs" && (
          <div className="divide-y divide-gray-100 border-y border-gray-100">
            {product.faqs.map((f) => (
              <details key={f.question} className="group py-1">
                <summary className="flex items-center justify-between gap-4 py-3 font-medium text-black">
                  {f.question}
                  <Icon name="plus" size={16} className="shrink-0 text-gray-500 transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="pb-4">{f.answer}</p>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
