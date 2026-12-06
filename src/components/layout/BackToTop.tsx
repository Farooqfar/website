"use client";

import Image from "next/image";
import { useLenis } from "lenis/react";

export default function BackToTop() {
  const lenis = useLenis();
  return (
    <button
      type="button"
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (lenis) lenis.scrollTo(0, { immediate: reduce, duration: 1.4 });
        else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        document.getElementById("main")?.focus({ preventScroll: true });
      }}
      className="group inline-flex items-center gap-2 self-start text-[13px]/5 text-white sm:self-auto"
    >
      Back to top
      <Image src="/icons/arrow-up.svg" alt="" width={16} height={16} className="transition-transform duration-300 group-hover:-translate-y-1" />
    </button>
  );
}
