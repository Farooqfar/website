"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

type SplitHeadingProps = {
  as?: ElementType;
  id?: string;
  children: ReactNode;
  className?: string;
  // "load" plays straight away (heroes), "scroll" when it enters the view
  trigger?: "load" | "scroll";
  delay?: number;
};

// Reveals a heading word by word, each word rising out of a mask.
// SplitText keeps the accessible name: the heading gets an aria-label with
// the full text and the split words are hidden from screen readers.
// Plain text only: never put links or other markup inside.
export default function SplitHeading({
  as: Tag = "h2",
  id,
  children,
  className = "",
  trigger = "scroll",
  delay = 0,
}: SplitHeadingProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        let split: SplitText | null = null;
        // Split after fonts load so line breaks match the final text
        document.fonts.ready.then(() => {
          if (!ref.current) return;
          split = SplitText.create(el, {
            type: "words",
            mask: "words",
            aria: "auto",
            autoSplit: true,
            onSplit: (self) => {
                // Load headings start hidden by CSS (see globals.css) to
                // avoid a flash before the split
                el.style.visibility = "visible";
                return gsap.from(self.words, {
                yPercent: 110,
                duration: 0.9,
                ease: "power4.out",
                stagger: 0.06,
                delay,
                ...(trigger === "scroll" && {
                  scrollTrigger: { trigger: el, start: "top 88%", once: true },
                }),
              });
            },
          });
        });
        return () => split?.revert();
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} id={id} className={className} data-split={trigger}>
      {children}
    </Tag>
  );
}
