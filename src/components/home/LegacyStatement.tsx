"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { legacy } from "@/config/home";

// "A legacy of excellence, built on quality trust and reliability since
// 1968." Grey and black words as in the design. As the statement scrolls
// through the screen, each word inks in from pale grey to its final colour,
// tied to the scroll position, so reading speed sets the pace.
export default function LegacyStatement() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(gsap.utils.toArray<HTMLElement>("[data-word]", ref.current), {
          color: "#dedede",
          stagger: 0.12,
          ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 50%", scrub: 0.6 },
        });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  const sentence = legacy.lines.map((line) => line.map(([text]) => text).join("")).join(" ");

  return (
    <section ref={ref} aria-label="Our promise" className="mx-auto max-w-site px-4 py-16 md:px-8 lg:py-24">
      <p className="sr-only">{sentence}</p>
      <p
        aria-hidden="true"
        className="text-center text-[30px]/[1.25] tracking-[-0.01em] sm:text-[42px]/[1.25] lg:text-[54px]/[66px]"
      >
        {legacy.lines.map((line, i) => (
          <span key={i} className="block">
            {line.map(([text, strong], j) =>
              text.trim() ? (
                <span key={j}>
                  {text.split(/(\s+)/).map((part, k) =>
                    part.trim() ? (
                      <span
                        key={k}
                        data-word
                        className={strong ? "font-normal text-black" : "font-light text-[#787878]"}
                      >
                        {part}
                      </span>
                    ) : (
                      part
                    ),
                  )}
                </span>
              ) : (
                text
              ),
            )}
          </span>
        ))}
      </p>
    </section>
  );
}
