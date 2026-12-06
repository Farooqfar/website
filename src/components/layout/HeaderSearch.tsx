"use client";

import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/client";
import { siteConfig } from "@/config/site";
import { formatPrice, perUnit } from "@/lib/format";
import type { ProductListResult } from "@/lib/catalog/types";

// Header search field, styled like the site's other inputs (square, grey
// border that darkens on hover and turns navy on focus), with live results. Typing shows matching products under the field (from the
// same API as the product list); arrow keys move through them, Enter opens
// the highlighted one or, with none highlighted, the full results page.
// Focus shows on the field's outer border only. Pressing "/" anywhere focuses
// the visible field.

const MIN_CHARS = 2;
const SHOWN = 6;

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

// Bolds the parts of a name that match the typed words
function Highlight({ text, query }: { text: string; query: string }) {
  const words = query.trim().split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent font-semibold text-navy">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export default function HeaderSearch({ className = "" }: { className?: string }) {
  const { action, placeholder } = siteConfig.account.search;
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const listId = `${id}-results`;
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = useDebounced(value.trim(), 180);
  const enabled = term.length >= MIN_CHARS;

  const { data, isFetching, isError } = useQuery({
    queryKey: ["catalog", "search", term],
    queryFn: ({ signal }) =>
      apiGet<ProductListResult>(`/api/products?${new URLSearchParams({ q: term })}`, signal),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const results = enabled && data ? data.items.slice(0, SHOWN) : [];
  const showResults = open && value.trim().length >= MIN_CHARS;
  const showPopular = open && value.trim().length < MIN_CHARS;
  const allHref = `${action}?${new URLSearchParams({ q: value.trim() })}`;

  // "/" focuses the visible field
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const typing = target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
      const input = inputRef.current;
      if (typing || !input || input.offsetParent === null) return;
      event.preventDefault();
      input.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close when the pointer or focus goes elsewhere
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        close();
      } else {
        setValue("");
      }
      return;
    }
    if (!showResults || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      const product = results[active];
      close();
      router.push(`/products/${product.slug}`);
    }
  }

  const activeId = active >= 0 && results[active] ? `${id}-opt-${results[active].slug}` : undefined;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <Form
        action={action}
        role="search"
        onSubmit={close}
        className="flex h-11 w-full items-center gap-2.5 border border-gray-300 bg-white pr-2.5 pl-3.5 transition-[border-color,box-shadow] duration-200 hover:border-gray-500 focus-within:border-navy focus-within:shadow-[inset_0_0_0_1px_var(--color-navy)] focus-within:hover:border-navy"
      >
        <label htmlFor={id} className="sr-only">
          {placeholder}
        </label>
        <Image src="/icons/search.svg" alt="" width={18} height={18} />
        <input
          ref={inputRef}
          id={id}
          name="q"
          type="search"
          role="combobox"
          aria-expanded={showResults || showPopular}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="peer min-w-0 flex-1 bg-transparent text-sm/[1.4] text-ink outline-none placeholder:text-muted focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {isFetching && enabled ? (
          <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-line-strong border-t-navy" />
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none hidden size-[22px] shrink-0 place-items-center border border-gray-300 bg-[#f6f7f9] font-sans text-xs/[14px] font-medium text-muted pointer-fine:grid pointer-fine:peer-focus:hidden"
          >
            /
          </kbd>
        )}
      </Form>

      {(showResults || showPopular) && (
        <div
          className="absolute top-[calc(100%+10px)] right-0 z-50 w-full min-w-[min(420px,calc(100vw-2rem))] origin-top animate-[search-pop_0.22s_cubic-bezier(0.22,1,0.36,1)] border border-line bg-white shadow-[0_24px_48px_-20px_rgb(11_42_91/0.35)] xl:w-[440px]"
          data-lenis-prevent
        >
          {showPopular && (
            <div className="p-4">
              <p className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Popular searches</p>
              <ul id={listId} className="mt-3 flex flex-wrap gap-2">
                {siteConfig.popularSearches.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => {
                        setValue(s);
                        inputRef.current?.focus();
                      }}
                      className="border border-line px-3 py-1.5 text-xs/4 font-medium text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showResults && (
            <>
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-xs/4 text-muted">
                <span aria-live="polite">
                  {!enabled || (isFetching && !data)
                    ? "Searching…"
                    : isError
                      ? "Search isn't available right now"
                      : `${data?.total ?? 0} ${data?.total === 1 ? "product" : "products"}`}
                </span>
                <span className="hidden pointer-fine:inline">↑ ↓ to move, Enter to open</span>
              </div>
              <ul id={listId} role="listbox" aria-label="Matching products" className="max-h-[min(60vh,420px)] overflow-y-auto py-1">
                {results.map((p, i) => (
                  <li key={p.slug} id={`${id}-opt-${p.slug}`} role="option" aria-selected={i === active}>
                    <Link
                      href={`/products/${p.slug}`}
                      tabIndex={-1}
                      onClick={close}
                      onPointerMove={() => setActive(i)}
                      className={`flex items-center gap-3.5 px-4 py-2.5 transition-colors ${i === active ? "bg-surface" : ""}`}
                    >
                      <span className="relative size-12 shrink-0 overflow-hidden bg-surface">
                        <Image src={p.image.src} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[13px]/[18px] font-normal text-body">
                          <Highlight text={p.name} query={term} />
                        </span>
                        <span className="mt-0.5 block text-[11px]/4 font-medium tracking-wide text-muted uppercase">{p.brand}</span>
                      </span>
                      <span className="shrink-0 text-right text-[13px]/4 font-semibold text-navy tabular-nums">
                        {formatPrice(p.price)}
                        <span className="block text-[11px] font-normal text-muted">{perUnit(p.unit)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {enabled && data && results.length === 0 && (
                  <li className="px-4 py-6 text-center text-sm text-body">
                    No products match &ldquo;{term}&rdquo;. Try a brand, colour or size.
                  </li>
                )}
              </ul>
              {data && data.total > 0 && (
                <Link
                  href={allHref}
                  onClick={close}
                  className="group/all flex items-center justify-between border-t border-line px-4 py-3 text-[13px] font-semibold text-navy transition-colors hover:bg-surface"
                >
                  See all {data.total} results for &ldquo;{value.trim()}&rdquo;
                  <span aria-hidden="true" className="transition-transform group-hover/all:translate-x-1">→</span>
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
