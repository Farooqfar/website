"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

// Hero choreography: the photo settles from a slight zoom while the
// eyebrow and breadcrumb fade up, then the photo drifts slower than the page
// as you scroll away (parallax). The title has its own word reveal.
export default function HeroMotion({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const media = ref.current?.querySelector("[data-hero-media]");
        const fades = ref.current?.querySelectorAll("[data-hero-fade], nav");
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
        if (media) intro.fromTo(media, { scale: 1.12 }, { scale: 1, duration: 1.8, ease: "power2.out" }, 0);
        if (fades?.length) intro.from(fades, { y: 14, autoAlpha: 0, duration: 0.8, stagger: 0.12 }, 0.2);

        if (media) {
          gsap.to(media, {
            yPercent: 18,
            ease: "none",
            scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: true },
          });
        }
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  );
}
