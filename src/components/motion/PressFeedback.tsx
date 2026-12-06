"use client";

import { useEffect } from "react";
import { gsap } from "@/lib/gsap";

// Click animation for every button on the site, from one listener.
// Pressing squeezes the button slightly; letting go springs it back.
// Keyboard presses (Enter / Space) get the same pulse. Opt out with
// data-press="off". Skipped entirely when the visitor prefers reduced motion.
const SELECTOR = 'button, [role="button"], [data-press]';

export default function PressFeedback() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pressed: HTMLElement | null = null;

    const target = (event: Event) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>(SELECTOR);
      if (!el || el.dataset.press === "off" || el.matches(":disabled,[aria-disabled='true']")) return null;
      return el;
    };

    const down = (event: PointerEvent) => {
      if (reduce.matches || event.button !== 0) return;
      const el = target(event);
      if (!el) return;
      pressed = el;
      gsap.to(el, { scale: 0.96, duration: 0.12, ease: "power2.out", overwrite: "auto" });
    };

    const release = () => {
      if (!pressed) return;
      gsap.to(pressed, { scale: 1, duration: 0.55, ease: "elastic.out(1.1, 0.45)", overwrite: "auto", clearProps: "scale" });
      pressed = null;
    };

    // detail === 0 means the click came from the keyboard
    const click = (event: MouseEvent) => {
      if (reduce.matches || event.detail !== 0) return;
      const el = target(event);
      if (!el) return;
      gsap.fromTo(
        el,
        { scale: 0.96 },
        { scale: 1, duration: 0.5, ease: "elastic.out(1.1, 0.45)", overwrite: "auto", clearProps: "scale" },
      );
    };

    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("pointerup", release, { passive: true });
    document.addEventListener("pointercancel", release, { passive: true });
    window.addEventListener("blur", release);
    document.addEventListener("click", click);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      document.removeEventListener("click", click);
    };
  }, []);

  return null;
}
