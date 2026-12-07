import type { SwiperModule, SwiperOptions } from "swiper/types";
import { effectInit } from "swiper/effect-utils";

// "Shutters" slide effect for Swiper (effect: "shutters").
//
// Every slide holds a few full-size copies of its photo, each clipped to one
// vertical strip ([data-shutter], with its photo in the first child). The
// slides are stacked like Swiper's fade effect, later slides on top, and a
// slide is drawn by how far it has come in:
//   - the next slide's strips slide in over the current photo, one after
//     another from the left, alternately from above and below, while the
//     photo inside each strip moves a little slower (parallax);
//   - going back, the strips slide out again and uncover the photo below;
//   - the photo being covered darkens a little ([data-shutter-shade]).
// Dragging moves the strips with the finger; a slide change animates them
// with CSS transitions, staggered strip by strip.
//
// virtualTranslate means Swiper never moves the wrapper, so it never sees a
// transitionend of its own: the effect sends one when the last strip lands.

export const SHUTTERS_EFFECT = "shutters" as unknown as SwiperOptions["effect"];

// Share of the drag, and of the transition time, taken by the stagger
const STAGGER = 0.35;
// How much slower the photo moves than its strip
const PARALLAX = 0.6;
// Darkness of a photo once it is fully covered
const SHADE = 0.45;

type SlideEl = HTMLElement & { progress: number; swiperSlideOffset: number };

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

const EffectShutters: SwiperModule = ({ swiper, on }) => {
  let doneTimer: ReturnType<typeof setTimeout> | undefined;

  const strips = (slideEl: HTMLElement) => Array.from(slideEl.querySelectorAll<HTMLElement>("[data-shutter]"));

  const setTranslate = () => {
    for (const el of swiper.slides as SlideEl[]) {
      // Stack every slide in the same place
      el.style.transform = `translate3d(${-el.swiperSlideOffset}px, 0, 0)`;
      // 1 = in place; 0 = strips fully out (a slide still to come)
      const shown = 1 + clamp(el.progress, -1, 0);
      // How far the next slide has closed over this one
      const covered = clamp(el.progress, 0, 1);
      const shade = el.querySelector<HTMLElement>("[data-shutter-shade]");
      if (shade) shade.style.opacity = String(covered * SHADE);

      const list = strips(el);
      list.forEach((strip, i) => {
        const lead = list.length > 1 ? i / (list.length - 1) : 0;
        const local = clamp((shown - STAGGER * lead) / (1 - STAGGER), 0, 1);
        const y = (1 - local) * 100 * (i % 2 ? 1 : -1);
        strip.style.transform = `translate3d(0, ${y}%, 0)`;
        const photo = strip.firstElementChild as HTMLElement | null;
        if (photo) photo.style.transform = `translate3d(0, ${-y * PARALLAX}%, 0)`;
      });
    }
  };

  const setTransition = (duration: number) => {
    for (const el of swiper.slides) {
      const shade = el.querySelector<HTMLElement>("[data-shutter-shade]");
      if (shade) shade.style.transitionDuration = `${duration}ms`;
      const list = strips(el);
      list.forEach((strip, i) => {
        const lead = list.length > 1 ? i / (list.length - 1) : 0;
        const delay = duration * STAGGER * lead;
        const own = duration * (1 - STAGGER);
        for (const target of [strip, strip.firstElementChild as HTMLElement | null]) {
          if (!target) continue;
          target.style.transitionDuration = `${own}ms`;
          target.style.transitionDelay = `${delay}ms`;
        }
      });
    }

    clearTimeout(doneTimer);
    if (duration && swiper.params.virtualTranslate) {
      doneTimer = setTimeout(() => {
        if (swiper.destroyed) return;
        swiper.animating = false;
        swiper.wrapperEl.dispatchEvent(new CustomEvent("transitionend", { bubbles: true, cancelable: true }));
      }, duration);
    }
  };

  on("destroy", () => clearTimeout(doneTimer));

  effectInit({
    effect: "shutters",
    swiper,
    on: on as never,
    setTranslate,
    setTransition,
    overwriteParams: () => ({
      slidesPerView: 1,
      slidesPerGroup: 1,
      watchSlidesProgress: true,
      spaceBetween: 0,
      virtualTranslate: !swiper.params.cssMode,
    }),
  });
};

export default EffectShutters;
