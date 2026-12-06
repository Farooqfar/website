"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { gsap, useGSAP } from "@/lib/gsap";

// One collapsible group in the shop sidebar ("Explore Our Products").
// Closed: grey title with a right chevron. Open: bold black title with a
// down chevron, as in the design. The height animates with GSAP.
export default function SidebarGroup({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const first = useRef(true);

  useGSAP(
    () => {
      const el = panel.current;
      if (!el) return;
      if (first.current) {
        first.current = false;
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (open) {
        gsap.fromTo(
          el,
          { height: 0, autoAlpha: 0 },
          { height: "auto", autoAlpha: 1, duration: reduce ? 0 : 0.45, ease: "power3.out", clearProps: "height" },
        );
        gsap.from(el.querySelectorAll("li"), { x: -8, autoAlpha: 0, duration: reduce ? 0 : 0.35, stagger: 0.04, delay: 0.05 });
      } else {
        gsap.to(el, { height: 0, autoAlpha: 0, duration: reduce ? 0 : 0.3, ease: "power2.inOut" });
      }
    },
    { dependencies: [open] },
  );

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        data-press="off"
        className={`group flex w-full items-center justify-between text-left text-sm/5 transition-colors ${
          open ? "font-semibold text-black" : "text-gray-700 hover:text-black"
        }`}
      >
        {title}
        <Icon
          name={open ? "chevronDown" : "chevronRight"}
          size={12}
          className="text-gray-500 transition-transform duration-300 group-hover:translate-x-0.5"
        />
      </button>
      <div
        id={id}
        ref={panel}
        inert={!open}
        className="overflow-hidden"
        style={defaultOpen ? undefined : { height: 0, visibility: "hidden", opacity: 0 }}
      >
        {children}
      </div>
    </div>
  );
}
