"use client";

import { gsap } from "@/lib/gsap";

// "Added to basket" flourish: a small copy of the product photo arcs from
// the button to the basket in the header. Horizontal and vertical moves use
// different eases, which bends the path into a curve.
export function flyToBasket(from: HTMLElement, imageSrc: string) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = document.querySelector<HTMLElement>("[data-basket-target]");
  if (!target) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (b.bottom < 0) return; // header scrolled away

  const size = 56;
  const dot = document.createElement("div");
  Object.assign(dot.style, {
    position: "fixed",
    left: `${a.left + a.width / 2 - size / 2}px`,
    top: `${a.top + a.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "9999px",
    backgroundImage: `url("${imageSrc}")`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    boxShadow: "0 10px 30px -8px rgb(11 42 91 / 0.55)",
    border: "2px solid #fff",
    zIndex: "70",
    pointerEvents: "none",
  });
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  gsap
    .timeline({ onComplete: () => dot.remove() })
    .fromTo(dot, { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25, ease: "back.out(2)" })
    .to(dot, { x: dx, duration: 0.8, ease: "power1.inOut" }, 0.2)
    .to(dot, { y: dy, duration: 0.8, ease: "back.in(1.4)" }, 0.2)
    .to(dot, { scale: 0.25, duration: 0.8, ease: "power2.in" }, 0.2)
    .to(dot, { autoAlpha: 0, duration: 0.15 }, 0.92)
    .to(target, { scale: 1.15, duration: 0.15, yoyo: true, repeat: 1, ease: "power2.out", clearProps: "scale" }, 0.9);
}
