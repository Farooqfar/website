"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import { useCompare, useSession } from "@/hooks/useShop";
import { formatPrice, perUnit } from "@/lib/format";
import { gsap, useGSAP } from "@/lib/gsap";
import { COMPARE_LIMIT } from "@/lib/session/types";
import { toast } from "@/lib/ui/toast";

// Sticky compare tray from the product page design. Appears once a product
// is added to compare and follows the shopper across the shop (the list
// lives in their session).
// "Ask the assistant" is left out until the AI assistant exists (weeks 10–13).
export default function CompareBar() {
  const { data } = useSession();
  const compare = useCompare();
  const items = data?.compare ?? [];
  const ref = useRef<HTMLDivElement>(null);
  const visible = items.length > 0;

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(el, {
        yPercent: visible ? 0 : 110,
        autoAlpha: visible ? 1 : 0,
        duration: reduce ? 0 : visible ? 0.55 : 0.35,
        ease: visible ? "power3.out" : "power2.in",
      });
    },
    { dependencies: [visible] },
  );

  // Tell the page how tall the bar is while it is open, so toasts and the
  // footer move up instead of hiding behind it
  useEffect(() => {
    const el = ref.current;
    const root = document.documentElement;
    if (!el || !visible) return;
    const update = () => root.style.setProperty("--dock-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--dock-h");
    };
  }, [visible]);

  const remove = (slug: string) =>
    compare.mutate({ action: "remove", slug }, { onError: (e) => toast.error(e.message) });

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Compare products"
      aria-hidden={!visible}
      inert={!visible}
      className="invisible fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white shadow-[0_-12px_32px_-20px_rgb(11_42_91/0.35)]"
    >
      <Container className="flex flex-wrap items-center gap-3 py-3 lg:flex-nowrap lg:gap-4 lg:py-4">
        <div className="mr-2 shrink-0">
          <p className="text-sm font-semibold text-black">Compare</p>
          <p className="text-xs text-gray-500">
            {items.length} of {COMPARE_LIMIT} products
          </p>
        </div>

        <ul className="flex min-w-0 flex-1 gap-3 overflow-x-auto">
          {items.map((p) => (
            <li key={p.slug} className="flex w-60 shrink-0 items-center gap-3 border border-gray-200 p-2 pr-1.5">
              <Image src={p.image.src} alt="" width={40} height={40} className="size-10 shrink-0 object-cover" />
              <Link href={`/products/${p.slug}`} className="min-w-0 flex-1">
                <span className="line-clamp-2 text-xs/[1.35] font-semibold text-black hover:underline">{p.name}</span>
                <span className="block text-[11px]/4 text-gray-500">
                  from {formatPrice(p.fromPrice)} {perUnit(p.unit)}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => remove(p.slug)}
                aria-label={`Remove ${p.name} from compare`}
                className="grid size-7 shrink-0 place-items-center text-gray-500 hover:bg-gray-100 hover:text-black"
              >
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
          {items.length < COMPARE_LIMIT && (
            <li className="shrink-0">
              <Link
                href="/products"
                className="flex h-full min-h-14 w-40 items-center justify-center gap-2 border border-dashed border-gray-300 text-xs text-gray-600 hover:border-gray-500 hover:text-black"
              >
                <Icon name="plusSmall" size={16} />
                Add a product
              </Link>
            </li>
          )}
        </ul>

        <div className="flex shrink-0 items-center gap-4">
          <button
            type="button"
            onClick={() => compare.mutate({ action: "clear" })}
            className="text-xs text-gray-700 underline underline-offset-4 hover:text-black"
          >
            Clear
          </button>
          <Button href="/compare" size="md" aria-disabled={items.length < 2 || undefined} className={items.length < 2 ? "pointer-events-none" : ""}>
            Compare {items.length} {items.length === 1 ? "product" : "products"}
          </Button>
        </div>
      </Container>
    </div>
  );
}
