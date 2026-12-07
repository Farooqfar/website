"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperClass } from "swiper/types";
import "swiper/css";
import EffectShutters, { SHUTTERS_EFFECT } from "@/components/home/shuttersEffect";
import styles from "./HomeHero.module.css";

type Slide = { src: string; alt: string; position: string };

// Strips per photo
const SHUTTERS = 6;
// One change, strips and stagger together
const SPEED = 1400;
// From the start of one change to the next
const DELAY = 6500;

// Background photos of the homepage hero, changed with the shutters effect
// (shuttersEffect.ts), and the hero's slide dots and arrows (Figma 4013:32).
// The photos move on by themselves while the hero is on screen and the tab
// is visible; a dot, an arrow or a swipe restarts the wait. With reduced
// motion they only change when asked, and instantly. The photos only set
// the scene (the headline is the same on every slide), so screen readers
// get the first photo's description once and the controls, not a live
// region.
//
// Autoplay is a timer here rather than Swiper's Autoplay module: that module
// reads the clock when Swiper is created, which happens during the server
// render, and Next.js refuses the current time in a prerendered component.
export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [swiper, setSwiper] = useState<SwiperClass | null>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  // Reduced motion: no autoplay, instant changes
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(el);
    const onVisibility = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Autoplay: wait, then move on; every change (active) starts a new wait
  useEffect(() => {
    if (!swiper || still || !inView || !tabVisible || slides.length < 2) return;
    const timer = setTimeout(() => {
      if (!swiper.destroyed) swiper.slideNext();
    }, DELAY);
    return () => clearTimeout(timer);
  }, [swiper, still, inView, tabVisible, active, slides.length]);

  return (
    <>
      <div ref={root} className={styles.bg}>
        <Swiper
          modules={[EffectShutters]}
          effect={SHUTTERS_EFFECT}
          loop={slides.length > 2}
          speed={still ? 0 : SPEED}
          // Swipe on touch screens; no dragging with a mouse
          simulateTouch={false}
          onSwiper={setSwiper}
          onRealIndexChange={(s) => setActive(s.realIndex)}
          className={styles.swiper}
        >
          {slides.map((slide, s) => (
            <SwiperSlide key={s} className={styles.slide}>
              {Array.from({ length: SHUTTERS }, (_, i) => (
                <div
                  key={i}
                  data-shutter
                  aria-hidden={i > 0 || s > 0 || undefined}
                  className={styles.strip}
                  style={{ "--l": `${(i * 100) / SHUTTERS}%`, "--r": `${((i + 1) * 100) / SHUTTERS}%` } as CSSProperties}
                >
                  <div className={styles.stripPhoto}>
                    <Image
                      src={slide.src}
                      alt={i === 0 && s === 0 ? slide.alt : ""}
                      fill
                      sizes="100vw"
                      preload={s === 0 && i === 0}
                      loading={s === 0 ? "eager" : undefined}
                      draggable={false}
                      className="object-cover"
                      style={{ objectPosition: slide.position }}
                    />
                  </div>
                </div>
              ))}
              <div data-shutter-shade className={styles.shade} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {slides.length > 1 && (
        <div className={styles.controls}>
          <div className={styles.dots}>
            {slides.map((slide, i) => (
              <button
                key={i}
                type="button"
                data-press="off"
                aria-label={`Show photo ${i + 1} of ${slides.length}`}
                aria-current={i === active || undefined}
                onClick={() => swiper?.slideToLoop(i)}
                className={styles.dot}
              >
                <span />
              </button>
            ))}
          </div>
          <div className={styles.arrows}>
            <button type="button" aria-label="Previous photo" onClick={() => swiper?.slidePrev()} className={styles.arrow}>
              <Chevron flip />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => swiper?.slideNext()} className={styles.arrow}>
              <Chevron />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className={flip ? "-scale-x-100" : undefined}>
      <path d="M7.5 4.5 13 10l-5.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
