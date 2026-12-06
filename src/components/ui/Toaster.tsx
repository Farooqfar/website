"use client";

import { useRef } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { dismiss, useToasts, type Toast } from "@/lib/ui/toast";
import { gsap, useGSAP } from "@/lib/gsap";

function ToastItem({ toast }: { toast: Toast }) {
  const ref = useRef<HTMLLIElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(ref.current, { y: 16, autoAlpha: 0, duration: 0.4, ease: "power3.out" });
    },
    { scope: ref },
  );
  const icon = toast.tone === "error" ? "danger" : toast.tone === "success" ? "checkCircle" : "info";
  return (
    <li
      ref={ref}
      className="pointer-events-auto flex w-full items-start gap-3 bg-navy px-4 py-3.5 text-sm/[1.5] text-white shadow-[0_16px_40px_-16px_rgb(11_42_91/0.7)] sm:w-96"
    >
      <Icon name={icon} size={20} className={toast.tone === "error" ? "mt-px text-red-300" : "mt-px text-white"} />
      <span className="flex-1">
        {toast.title}
        {toast.action && (
          <>
            {" "}
            <Link href={toast.action.href} className="font-semibold underline underline-offset-4" onClick={() => dismiss(toast.id)}>
              {toast.action.label}
            </Link>
          </>
        )}
      </span>
      <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss" className="-m-1 grid size-7 place-items-center text-white/70 hover:text-white">
        <Icon name="close" size={16} />
      </button>
    </li>
  );
}

// Toast stack, bottom centre on phones and bottom right on desktop. It sits
// above the compare bar when that is open (--dock-h, set by CompareBar).
// role="status" makes screen readers announce each new message.
export default function Toaster() {
  const toasts = useToasts();
  return (
    <ol
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--dock-h)+1rem)] z-[60] flex flex-col items-end gap-2 transition-[bottom] duration-500 ease-out sm:inset-x-auto sm:right-6 sm:bottom-[calc(var(--dock-h)+1.5rem)]"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </ol>
  );
}
