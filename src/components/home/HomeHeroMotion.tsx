"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

// Homepage hero entrance, played once on load:
//   1. the headline rises word by word out of its masks
//   2. the denim photo opens from the top step (clip) while it settles from
//      a slight zoom
//   3. intro, buttons and the trust badge fade up; avatars pop in, stars fill
//   4. the "New" cards slide in from the right edge, and the brand ring
//      turns in between the headline and the trust badge
// Nothing moves on scroll: the photo is fixed to the window by the stylesheet
// (HomeHero.module.css), so its frame simply scrolls over it.
// The content is complete without scripts and for reduced motion.
export default function HomeHeroMotion({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(ref);
        // Leave no clip behind once the photo is open (the stylesheet's
        // hidden start state only applies while there is no inline value)
        const unclip = () => q("[data-hero-frame]").forEach((el: HTMLElement) => (el.style.clipPath = "none"));
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.fromTo(
          q("[data-hero-word]"),
          { yPercent: 110, visibility: "visible" },
          { yPercent: 0, duration: 1.05, ease: "power4.out", stagger: 0.07 },
          0.05,
        )
          .fromTo(
            q("[data-hero-frame]"),
            { clipPath: "inset(0% 0% 100% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut", onComplete: unclip },
            0.15,
          )
          // clearProps: no transform left on the photo once it has settled
          .fromTo(q("[data-hero-media]"), { scale: 1.14 }, { scale: 1, duration: 2, ease: "power2.out", clearProps: "transform" }, 0.15)
          .from(q("[data-hero-intro] > *"), { y: 22, autoAlpha: 0, duration: 0.9, stagger: 0.12 }, 0.7)
          // Trust badge: avatars slide up one after another, then the plus,
          // the stars and each line of text, all from below
          .from(q("[data-hero-avatar]"), { y: 36, autoAlpha: 0, duration: 0.8, ease: "back.out(1.6)", stagger: 0.1 }, 0.55)
          .from(q("[data-hero-plus]"), { y: 20, autoAlpha: 0, duration: 0.6 }, 0.9)
          .from(q("[data-hero-star]"), { yPercent: 120, autoAlpha: 0, duration: 0.55, ease: "back.out(2.2)", stagger: 0.06 }, 0.95)
          .fromTo(
            q("[data-hero-trust-line]"),
            { yPercent: 110, visibility: "visible" },
            { yPercent: 0, duration: 0.85, ease: "power4.out", stagger: 0.1 },
            1.1,
          )
          .from(q("[data-hero-card]"), { x: 80, autoAlpha: 0, duration: 1, stagger: 0.12 }, 1.05)
          // The brand ring turns in from a little smaller (it then keeps
          // turning by itself, in CSS)
          .fromTo(
            q("[data-hero-ring]"),
            { autoAlpha: 0, scale: 0.8, rotate: -40 },
            { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.3, ease: "power3.out", clearProps: "transform" },
            0.6,
          );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} aria-labelledby="hero-title" className={className}>
      {children}
    </section>
  );
}
