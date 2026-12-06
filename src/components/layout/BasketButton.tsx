"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { useSession } from "@/hooks/useShop";
import { gsap, useGSAP } from "@/lib/gsap";

// Round navy basket button with the line count from the session. The badge
// pops when the count goes up.
export default function BasketButton() {
  const { cart } = siteConfig.account;
  const { data } = useSession();
  const count = data?.basket.count ?? 0;
  const badge = useRef<HTMLSpanElement>(null);
  const previous = useRef(count);

  useGSAP(
    () => {
      const grew = count > previous.current;
      previous.current = count;
      if (!grew || !badge.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(badge.current, { scale: 0.4 }, { scale: 1, duration: 0.6, ease: "elastic.out(1.2, 0.4)" });
    },
    { dependencies: [count] },
  );

  return (
    <Link
      href={cart.href}
      aria-label={count > 0 ? `${cart.label}, ${count} ${count === 1 ? "item" : "items"}` : cart.label}
      className="relative grid size-11 shrink-0 place-items-center rounded-full bg-navy transition-colors hover:bg-navy-hover"
      data-press
      data-basket-target
    >
      <Image src="/icons/bag.svg" alt="" width={20} height={20} />
      {count > 0 && (
        <span
          ref={badge}
          aria-hidden="true"
          className="absolute -top-1 left-[30px] grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-white bg-blue px-1 text-[10px]/3 font-semibold text-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
