"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { gsap, useGSAP } from "@/lib/gsap";

export default function MobileFilters({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useGSAP(
    () => {
      const el = panel.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(el, {
        height: open ? "auto" : 0,
        autoAlpha: open ? 1 : 0,
        duration: reduce ? 0 : 0.4,
        ease: "power3.inOut",
      });
    },
    { dependencies: [open] },
  );

  return (
    <div className="border border-gray-200">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-semibold text-black"
      >
        <span className="flex items-center gap-2">
          <Icon name="filters" size={18} />
          Browse and filter
        </span>
        <Icon name="chevronDown" size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={id} ref={panel} inert={!open} className="invisible h-0 overflow-hidden opacity-0">
        <div className="border-t border-gray-200 px-4 pt-5">{children}</div>
      </div>
    </div>
  );
}
