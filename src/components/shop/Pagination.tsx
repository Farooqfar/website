"use client";

import Icon from "@/components/ui/Icon";

// "‹ 1 / 4 ›" from the product list design.
export default function Pagination({
  page,
  pageCount,
  onChange,
  onIntent,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  // Hover or focus on an arrow: a chance to prefetch that page
  onIntent?: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  const arrow =
    "grid size-10 place-items-center text-gray-400 transition-colors hover:text-black disabled:text-gray-200";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-6">
      <button
        type="button"
        className={arrow}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        onPointerEnter={() => page > 1 && onIntent?.(page - 1)}
        onFocus={() => page > 1 && onIntent?.(page - 1)}
        aria-label="Previous page"
      >
        <Icon name="chevronLeft" size={14} />
      </button>
      <p className="min-w-12 text-center text-sm text-black tabular-nums">
        <span className="sr-only">Page </span>
        {page}
        <span aria-hidden="true"> / </span>
        <span className="sr-only"> of </span>
        {pageCount}
      </p>
      <button
        type="button"
        className={arrow}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        onPointerEnter={() => page < pageCount && onIntent?.(page + 1)}
        onFocus={() => page < pageCount && onIntent?.(page + 1)}
        aria-label="Next page"
      >
        <Icon name="chevronRight" size={14} />
      </button>
    </nav>
  );
}
