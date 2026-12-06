"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useLenis } from "lenis/react";
import Icon from "@/components/ui/Icon";
import { gsap } from "@/lib/gsap";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

// Modal built on the native <dialog>: the browser handles focus trapping,
// Escape and the backdrop. Smooth scrolling pauses while it's open.
export default function Dialog({ open, onClose, title, description, children, className = "" }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      lenis?.stop();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.fromTo(dialog, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" });
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, lenis]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => {
      lenis?.start();
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose, lenis]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      aria-describedby={description ? "dialog-description" : undefined}
      data-lenis-prevent
      // Clicking the backdrop (the dialog element itself) closes it
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto bg-white p-0 text-gray-700 shadow-[0_24px_60px_-20px_rgb(11_42_91/0.45)] ${className}`}
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-6">
          <div>
            <h2 id="dialog-title" className="text-xl/[1.3] font-semibold text-black">
              {title}
            </h2>
            {description && (
              <p id="dialog-description" className="mt-1.5 text-sm/[1.6] text-gray-600">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center text-gray-500 transition-colors hover:bg-gray-100 hover:text-black"
          >
            <Icon name="close" size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
