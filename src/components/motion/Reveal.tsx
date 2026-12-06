"use client";

import { useRef, type ElementType, type ReactNode, type ComponentPropsWithoutRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

type RevealProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  // Children with data-reveal animate in as a staggered batch when they
  // scroll into view. Without any, the wrapper itself animates.
  stagger?: number;
  y?: number;
  // Look for new children again when this changes. Key it on what is
  // actually rendered (the ids in the list), not on the request, or it can
  // run before the new items are in the DOM.
  replayKey?: string | number;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children">;

const START = 0.92; // reveal once an item's top passes 92% of the viewport

// Scroll reveal. Content is visible without JavaScript and for reduced
// motion: the hidden start state is only set by GSAP when it can animate.
//
// Each element is armed once (data-reveal-armed). When the list changes,
// React keeps the DOM nodes it can reuse, so only the new ones animate and
// nothing the visitor has already seen is hidden again. Earlier runs are not
// reverted on update for the same reason; everything reverts on unmount.
export default function Reveal<T extends ElementType = "div">({
  as,
  children,
  stagger = 0.08,
  y = 28,
  replayKey,
  ...props
}: RevealProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray<HTMLElement>(root.querySelectorAll("[data-reveal]"));
        const all = items.length ? items : [root];
        const fresh = all.filter((el) => !("revealArmed" in el.dataset));
        // Armed earlier but not shown yet. The list may have changed under
        // them (a filter moved a card from the bottom to the top), so their
        // triggers can be out of date.
        const waiting = all.filter((el) => el.dataset.revealArmed === "wait");
        if (!fresh.length && !waiting.length) return;

        // Measure before hiding (the start state moves items down by y)
        const line = window.innerHeight * START;
        const onScreen = (el: HTMLElement) => el.getBoundingClientRect().top < line;
        const now = [...waiting.filter(onScreen), ...fresh.filter(onScreen)];
        const below = fresh.filter((el) => !onScreen(el));

        for (const el of fresh) el.dataset.revealArmed = "wait";
        gsap.set(fresh, { autoAlpha: 0, y });

        const show = (batch: Element[]) => {
          for (const el of batch) (el as HTMLElement).dataset.revealArmed = "done";
          return gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            ease: "power3.out",
            stagger,
            overwrite: true,
            clearProps: "transform,visibility",
          });
        };

        // Items already on screen (or scrolled past) animate now: a new
        // trigger only fires on the next scroll, which may never come
        if (now.length) show(now);
        if (below.length) ScrollTrigger.batch(below, { start: `top ${START * 100}%`, once: true, onEnter: show });
        // Re-measure the triggers of items still waiting further down
        if (waiting.length) ScrollTrigger.refresh();

        return () => {
          for (const el of fresh) delete el.dataset.revealArmed;
        };
      });
    },
    { scope: ref, dependencies: [replayKey] },
  );

  return (
    <Tag ref={ref} {...props}>
      {children}
    </Tag>
  );
}
