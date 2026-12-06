"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import Reveal from "@/components/motion/Reveal";
import { story } from "@/config/home";

// "Our Story" as a scroll timeline. On large screens the section pins while
// you scroll: the year in the right column runs from 1968 to 2027, the A&N
// slider travels down the zip in the middle and closes it, and each chapter
// takes over the left (story and photo) and right (label and summary) as the
// year reaches it. The years at the top jump to a chapter.
// Small screens and reduced motion get the same chapters as a simple list.

const { chapters, from, to } = story;
const span = to - from;
const chapterAt = (year: number) => {
  let index = 0;
  chapters.forEach((c, i) => {
    if (year >= c.year) index = i;
  });
  return index;
};

export default function OurStory() {
  const ref = useRef<HTMLElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const lenis = useLenis();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const stage = ref.current?.querySelector<HTMLElement>("[data-story-stage]");
        const zip = ref.current?.querySelector<HTMLElement>("[data-zip]");
        const year = ref.current?.querySelector<HTMLElement>("[data-year]");
        const bar = ref.current?.querySelector<HTMLElement>("[data-bar]");
        if (!stage) return;
        let current = 0;
        trigger.current = ScrollTrigger.create({
          trigger: stage,
          pin: true,
          start: "top top",
          end: `+=${chapters.length * 70}%`,
          scrub: true,
          // No anticipatePin: Lenis and ScrollTrigger share GSAP's ticker, so
          // the pin lands exactly; anticipating made it jump ~40px early.
          onUpdate: (self) => {
            const p = self.progress;
            const y = Math.round(from + p * span);
            zip?.style.setProperty("--p", String(p));
            if (bar) bar.style.transform = `scaleX(${p})`;
            if (year) year.textContent = String(y);
            const index = chapterAt(y);
            if (index !== current) {
              current = index;
              setActive(index);
            }
          },
        });
        return () => {
          trigger.current = null;
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  // Scroll to the point where a chapter's year comes up
  const jump = (index: number) => {
    const st = trigger.current;
    if (!st) return;
    const fraction = (chapters[index].year - from) / span;
    const target = st.start + (st.end - st.start) * Math.min(fraction + 0.005, 1);
    if (lenis) lenis.scrollTo(target, { duration: 1.2 });
    else window.scrollTo({ top: target, behavior: "smooth" });
  };

  const chapter = chapters[active];

  return (
    <section ref={ref} id="story" aria-label="Our Story" className="scroll-mt-24">
      {/* Pinned timeline (large screens, motion allowed) */}
      <div data-story-stage className="hidden bg-white lg:motion-safe:block">
        <div className="mx-auto flex min-h-svh max-w-site flex-col justify-center px-8 py-14 xl:px-gutter">
          <div className="flex items-end justify-between gap-10">
            <h2 className="text-[52px]/[1.15] tracking-[-0.03em] text-navy">
              <span className="font-normal">{story.title[0]}</span> <span className="font-semibold">{story.title[1]}</span>
            </h2>
            <div className="w-full max-w-[560px] pb-3">
              <ol className="flex justify-between">
                {chapters.map((c, i) => (
                  <li key={c.year}>
                    <button
                      type="button"
                      onClick={() => jump(i)}
                      aria-current={i === active ? "step" : undefined}
                      className={`text-xs/4 font-semibold tracking-[0.08em] tabular-nums transition-colors duration-300 ${
                        i === active ? "text-navy" : i < active ? "text-[#94a3b8]" : "text-[#cbd5e1] hover:text-[#94a3b8]"
                      }`}
                    >
                      {c.year}
                      <span className="sr-only">: {c.label}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <div className="relative mt-3 h-px bg-[#e2e6ec]">
                <span data-bar className="absolute inset-0 origin-left scale-x-0 bg-navy" />
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-[1fr_192px_1fr]">
            {/* Left: the chapter's story and photo */}
            <div className="text-right">
              <div className="grid">
                {chapters.map((c, i) => (
                  <p
                    key={c.year}
                    aria-hidden={i !== active}
                    className={`col-start-1 row-start-1 ml-auto max-w-[580px] text-lg/7 font-light text-[#555a62] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      i === active ? "translate-y-0 opacity-100" : i < active ? "-translate-y-6 opacity-0" : "translate-y-6 opacity-0"
                    }`}
                  >
                    {c.text}
                  </p>
                ))}
              </div>
              <div className="relative mt-10 ml-auto aspect-[370/240] w-[370px] overflow-hidden bg-surface shadow-[0_18px_30px_-18px_rgb(0_0_0/0.45)]">
                {chapters.map((c, i) => (
                  <Image
                    key={c.year}
                    src={c.image.src}
                    alt={i === active ? c.image.alt : ""}
                    fill
                    sizes="370px"
                    className={`object-cover transition-[opacity,transform,clip-path] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      i === active ? "scale-100 opacity-100 [clip-path:inset(0_0_0_0)]" : "scale-110 opacity-0 [clip-path:inset(0_0_100%_0)]"
                    }`}
                  />
                ))}
              </div>
            </div>

            <ZipTrack />

            {/* Right: the running year and the chapter's summary */}
            <div>
              <p className="text-[128px]/[1] font-medium tracking-[-0.04em] text-[#005696] tabular-nums">
                <span data-year aria-hidden="true">
                  {from}
                </span>
                <span className="sr-only">{chapter.year}</span>
              </p>
              <div className="mt-12 grid max-w-[448px]">
                {chapters.map((c, i) => (
                  <div
                    key={c.year}
                    aria-hidden={i !== active}
                    className={`col-start-1 row-start-1 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      i === active ? "translate-x-0 opacity-100" : i < active ? "-translate-x-6 opacity-0" : "translate-x-6 opacity-0"
                    }`}
                  >
                    <p className="flex items-center gap-2 text-sm/4 font-semibold tracking-[0.08em] text-[#94a3b8] uppercase">
                      <span aria-hidden="true" className="h-px w-6 bg-[#94a3b8]/70" />
                      {c.label}
                    </p>
                    <p className="mt-4 text-[17px]/[25px] font-light text-[#64748b]">{c.aside}</p>
                  </div>
                ))}
              </div>
              <p className="mt-10 text-xs/4 font-medium text-[#94a3b8] tabular-nums">
                {String(active + 1).padStart(2, "0")} / {String(chapters.length).padStart(2, "0")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Chapters as a list (small screens, reduced motion) */}
      <div className="mx-auto max-w-site px-4 md:px-8 lg:motion-safe:hidden xl:px-gutter">
        <h2 className="text-[40px]/[1.1] tracking-[-0.03em] text-navy sm:text-[52px]/[1.15]">
          <span className="font-normal">{story.title[0]}</span> <span className="font-semibold">{story.title[1]}</span>
        </h2>
        <Reveal as="ol" className="mt-10 border-l border-[#e2e6ec]" stagger={0.08}>
          {chapters.map((c) => (
            <li key={c.year} data-reveal className="relative pb-12 pl-6 last:pb-0 sm:pl-10">
              <span aria-hidden="true" className="absolute top-3 -left-[5px] size-[9px] rounded-full bg-[#005696]" />
              <p className="text-[44px]/[1] font-medium tracking-[-0.03em] text-[#005696] tabular-nums">{c.year}</p>
              <p className="mt-3 text-sm/4 font-semibold tracking-[0.08em] text-[#94a3b8] uppercase">{c.label}</p>
              <p className="mt-3 max-w-[640px] text-base/7 font-light text-[#555a62]">{c.text}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

// Two rows of teeth: open (apart, pale) below the slider, closed above it.
const teeth = (offset: number) => ({
  backgroundImage: "repeating-linear-gradient(to bottom, currentColor 0 4.5px, transparent 4.5px 12px)",
  backgroundPositionY: `${offset}px`,
});

function ZipTrack() {
  return (
    <div aria-hidden="true" className="relative">
      <div data-zip className="absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 [--p:0]">
        <div className="absolute inset-0 text-[#e5e7eb]">
          <span className="absolute inset-y-0 left-[8.5px] w-3 rounded-[2px]" style={teeth(0)} />
          <span className="absolute inset-y-0 left-[27.5px] w-3 rounded-[2px]" style={teeth(6)} />
        </div>
        <div className="absolute inset-0 text-[#cbd5e1]" style={{ clipPath: "inset(0 0 calc((1 - var(--p)) * 100%) 0)" }}>
          <span className="absolute inset-y-0 left-[11.5px] w-3" style={teeth(0)} />
          <span className="absolute inset-y-0 left-[24.5px] w-3" style={teeth(6)} />
        </div>
        <Image
          src="/images/home/zip-slider.svg"
          alt=""
          width={36}
          height={124}
          className="absolute left-1.5 -translate-y-[30%]"
          style={{ top: "calc(var(--p) * 100%)" }}
        />
      </div>
    </div>
  );
}
