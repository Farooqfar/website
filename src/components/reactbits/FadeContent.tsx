"use client";

import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

// React Bits "FadeContent" (reactbits.dev, MIT), ported to TypeScript and to
// this project's GSAP setup (@/lib/gsap, useGSAP, ScrollTrigger kept in step
// with Lenis). The content fades in, optionally from a blur, once it scrolls
// into view.
//
// Changes from the original:
//   - durations and delays are in milliseconds, as in React Bits' CSS version
//   - with reduced motion, or without scripts, the content is simply shown
//     (the hidden start state is in globals.css: [data-fade-content])
//   - content that is already on screen, or scrolled past, fades in at once
//   - the blur is cleared when the fade ends: a filter left on the wrapper
//     would stop any glass (backdrop-filter) inside it from blurring the page
export type FadeContentProps = {
  children: ReactNode;
  blur?: boolean;
  duration?: number;
  ease?: string;
  delay?: number;
  // How much of the element must be on screen before it fades in (0 to 1)
  threshold?: number;
  initialOpacity?: number;
} & HTMLAttributes<HTMLDivElement>;

export default function FadeContent({
  children,
  blur = false,
  duration = 1000,
  ease = "power2.out",
  delay = 0,
  threshold = 0.1,
  initialOpacity = 0,
  ...props
}: FadeContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // In view once `threshold` of its height is above the bottom of the
        // screen (as the original's IntersectionObserver threshold)
        const box = el.getBoundingClientRect();
        const onScreen = box.top + box.height * threshold < window.innerHeight;

        gsap.set(el, { autoAlpha: initialOpacity, filter: blur ? "blur(10px)" : "none" });
        // From here GSAP holds the start state, not the stylesheet
        el.dataset.fadeReady = "";

        const tween = gsap.to(el, {
          autoAlpha: 1,
          filter: blur ? "blur(0px)" : "none",
          duration: duration / 1000,
          delay: delay / 1000,
          ease,
          paused: true,
          clearProps: "filter,visibility",
        });

        if (onScreen) {
          tween.play();
          return;
        }
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: `${threshold * 100}% bottom`,
          once: true,
          onEnter: () => tween.play(),
        });
        return () => trigger.kill();
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [blur, duration, ease, delay, threshold, initialOpacity] },
  );

  return (
    <div ref={ref} data-fade-content {...props}>
      {children}
    </div>
  );
}
