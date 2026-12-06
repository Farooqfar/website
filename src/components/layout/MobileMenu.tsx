"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useLenis } from "lenis/react";
import { siteConfig } from "@/config/site";

// Menu for screens narrower than 1280px, where the six nav links and the
// account links don't fit in one row. The design is desktop only, so this
// panel follows the header's type and colours.
export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const lenis = useLenis();
  const { nav } = siteConfig;
  const { trade, login } = siteConfig.account;
  const { helpLinks } = siteConfig.announcement;

  // Stop the page scrolling behind the open menu, and close it with Escape.
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, lenis]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        className="-ml-2.5 grid size-11 place-items-center text-navy xl:hidden"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          )}
        </svg>
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute inset-x-0 top-full z-40 max-h-[calc(100svh-6rem)] overflow-y-auto border-t border-line bg-white shadow-[0_16px_32px_-16px_rgb(11_42_91/0.25)] xl:hidden"
          data-lenis-prevent
        >
          <nav aria-label="Main" className="px-4 md:px-8">
            <ul>
              {nav.map((link) => (
                <li key={link.href} className="border-b border-line">
                  <Link
                    href={link.href}
                    onClick={close}
                    className="flex h-14 items-center text-base font-medium text-navy"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-1 px-4 py-4 md:px-8">
            <Link
              href={trade.href}
              onClick={close}
              className="flex h-11 items-center gap-2 text-sm font-medium text-navy"
            >
              <Image src="/icons/briefcase.svg" alt="" width={20} height={20} />
              {trade.label} trade account
            </Link>
            <Link
              href={login.href}
              onClick={close}
              className="flex h-11 items-center gap-2 text-sm font-medium text-navy"
            >
              <Image src="/icons/user.svg" alt="" width={20} height={20} />
              {login.label}
            </Link>
          </div>

          <ul className="flex gap-6 border-t border-line px-4 py-4 text-xs font-medium text-muted md:px-8">
            {helpLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className="hover:text-navy">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
