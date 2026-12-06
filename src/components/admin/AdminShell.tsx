"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/ui/Icon";
import { adminNav, canView } from "@/config/admin";
import { useApiMutation } from "@/hooks/useShop";
import { apiGet } from "@/lib/api/client";
import type { ActivityEntry, StaffRole } from "@/lib/store/types";
import { staffRoleLabels } from "@/lib/store/types";

// The admin's frame: the sidebar (sections from config/admin.ts, only the
// areas the role can open), the top bar with search, today's date, a link to
// the store and recent activity, and the filter bar above each list.

export function AdminLogo() {
  return (
    <Link
      href="/admin"
      aria-label="A&N admin, overview"
      className="relative block h-14 w-[90px] overflow-hidden"
    >
      <Image
        src="/images/brand/an-logo.png"
        alt=""
        width={122}
        height={154}
        loading="eager"
        className="absolute -top-[35px] -left-[5px] h-[123px] w-[98px] max-w-none object-cover"
      />
    </Link>
  );
}

export function AdminNav({
  role,
  name,
  counts,
}: {
  role: StaffRole;
  name: string;
  counts: { orders: number; quotes: number; customers: number };
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav
        aria-label="Admin"
        className="flex-1 overflow-y-auto px-3 pb-6"
        data-lenis-prevent
      >
        {adminNav.map((section) => {
          const items = section.items.filter(
            (i) => !i.area || canView(role, i.area),
          );
          if (!items.length) return null;
          return (
            <div
              key={section.title ?? "top"}
              className={section.title ? "mt-6" : "mt-2"}
            >
              {section.title && (
                <p className="mb-2 px-3 text-[10px]/4 font-semibold tracking-[0.14em] text-muted uppercase">
                  {section.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const on = isActive(item.href);
                  const count = item.count ? counts[item.count] : 0;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={on ? "page" : undefined}
                        className={`relative flex h-9 items-center gap-3 px-3 text-[13px] transition-colors duration-150 ${
                          on
                            ? "bg-[#f2f4f7] font-medium text-navy before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:bg-navy"
                            : "text-body hover:bg-[#f7f8fa] hover:text-navy"
                        }`}
                      >
                        <Icon
                          name={item.icon}
                          size={18}
                          className={on ? "text-navy" : "text-[#5b6b82]"}
                        />
                        <span className="flex-1">{item.label}</span>
                        {count > 0 && (
                          <span
                            className={`text-[11px] tabular-nums ${item.count === "customers" ? "font-semibold text-[#c2410c]" : "text-muted"}`}
                          >
                            {count}
                            <span className="sr-only">
                              {item.count === "customers"
                                ? " waiting for approval"
                                : " need action"}
                            </span>
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <UserMenu name={name} role={role} />
    </>
  );
}

// Below the lg breakpoint the sidebar becomes a drawer behind a menu button
export function AdminMobileNav(props: {
  role: StaffRole;
  name: string;
  counts: { orders: number; quotes: number; customers: number };
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const opener = button.current;
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      opener?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label="Open the admin menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex size-9 shrink-0 items-center justify-center border border-[#d5dbe3] bg-white text-navy transition-colors hover:border-navy"
      >
        <Icon name="menu" size={18} />
      </button>
      {/* Portalled to <body>: the top bar's backdrop blur would otherwise
          become the containing block and clip the fixed drawer */}
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div
              aria-hidden="true"
              className="admin-drawer-scrim absolute inset-0 bg-[rgb(11_42_91/0.45)]"
              onClick={() => setOpen(false)}
            />
            <div
              className="admin-drawer absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[#e2e6ec] bg-white"
              onClick={(e) => {
                // A link inside closes the drawer as the next page loads
                if ((e.target as HTMLElement).closest("a")) setOpen(false);
              }}
            >
              <div className="flex items-start justify-between px-6 pt-5 pb-4">
                <AdminLogo />
                <button
                  type="button"
                  autoFocus
                  aria-label="Close the admin menu"
                  onClick={() => setOpen(false)}
                  className="-mr-2 inline-flex size-9 items-center justify-center text-muted transition-colors hover:text-navy"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
              <AdminNav {...props} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function UserMenu({ name, role }: { name: string; role: StaffRole }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const menuId = useId();
  const logout = useApiMutation<Record<string, never>, { redirect: string }>(
    "POST",
    "/api/admin/auth/logout",
  );

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative border-t border-[#e2e6ec] px-3 py-3">
      {open && (
        <div
          id={menuId}
          className="absolute inset-x-3 bottom-full mb-2 animate-[search-pop_0.2s_ease-out] border border-[#e2e6ec] bg-white py-1 shadow-[0_12px_32px_-12px_rgb(11_42_91/0.35)]"
        >
          <Link
            href="/"
            target="_blank"
            className="flex h-9 items-center gap-2.5 px-3 text-[13px] text-body hover:bg-[#f7f8fa] hover:text-navy"
          >
            <Icon name="home" size={16} />
            View store
          </Link>
          <button
            type="button"
            onClick={() =>
              logout.mutate(
                {},
                { onSuccess: (r) => router.replace(r.redirect) },
              )
            }
            disabled={logout.isPending}
            className="flex h-9 w-full items-center gap-2.5 px-3 text-left text-[13px] text-body hover:bg-[#f7f8fa] hover:text-navy"
          >
            <Icon name="logout" size={16} />
            {logout.isPending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition-colors hover:bg-[#f7f8fa]"
      >
        <span className="min-w-0">
          <span className="block truncate text-[13px]/5 font-medium text-navy">
            {name}
          </span>
          <span className="block text-[11px]/4 text-muted">
            {staffRoleLabels[role]}
          </span>
        </span>
        <Icon
          name="chevronDown"
          size={16}
          className={`text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ search

type Hit = { id: string; label: string; detail: string; href: string };
type Results = { orders: Hit[]; customers: Hit[]; products: Hit[] };

export function AdminSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  // "/" focuses the search, as the keycap in the design says
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.key === "/" &&
        !/INPUT|TEXTAREA|SELECT/.test(target.tagName) &&
        !target.isContentEditable
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      apiGet<Results>(
        `/api/admin/search?q=${encodeURIComponent(term)}`,
        controller.signal,
      )
        .then((r) => {
          setResults(r);
          setActive(0);
        })
        .catch(() => {});
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  const shown = q.trim().length >= 2 ? results : null;
  const flat = shown
    ? [...shown.orders, ...shown.customers, ...shown.products]
    : [];
  const go = (hit: Hit) => {
    setOpen(false);
    setQ("");
    router.push(hit.href);
  };

  const group = (title: string, hits: Hit[], offset: number) =>
    hits.length > 0 && (
      <div key={title} role="group" aria-label={title} className="py-1">
        <p className="px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">
          {title}
        </p>
        {hits.map((h, i) => (
          <button
            key={h.id}
            id={`${listId}-${offset + i}`}
            role="option"
            aria-selected={active === offset + i}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(h)}
            onMouseEnter={() => setActive(offset + i)}
            className={`flex w-full items-baseline justify-between gap-4 px-3 py-2 text-left text-[13px] ${active === offset + i ? "bg-[#f2f4f7]" : ""}`}
          >
            <span className="truncate font-medium text-navy">{h.label}</span>
            <span className="shrink-0 truncate text-xs text-muted">
              {h.detail}
            </span>
          </button>
        ))}
      </div>
    );

  return (
    <div className="relative w-full max-w-[300px]">
      <Icon
        name="search"
        size={16}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
      />
      <input
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!flat.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % flat.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a - 1 + flat.length) % flat.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            go(flat[active]);
          }
        }}
        role="combobox"
        aria-expanded={open && !!shown}
        aria-controls={listId}
        aria-activedescendant={
          open && flat.length ? `${listId}-${active}` : undefined
        }
        aria-label="Search orders, products or customers"
        placeholder="Search orders, products or customers"
        className="h-9 w-full border border-[#d5dbe3] bg-white pr-9 pl-9 text-[13px] text-ink placeholder:text-muted/80 focus:border-navy focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 grid h-5 min-w-5 -translate-y-1/2 place-items-center border border-[#d5dbe3] px-1 text-[11px] text-muted">
        /
      </kbd>
      {open && shown && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="absolute inset-x-0 top-full z-40 mt-1 max-h-96 animate-[search-pop_0.2s_ease-out] overflow-y-auto border border-[#e2e6ec] bg-white shadow-[0_16px_40px_-16px_rgb(11_42_91/0.35)]"
          data-lenis-prevent
        >
          {flat.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-muted">
              Nothing matches “{q.trim()}”.
            </p>
          ) : (
            <>
              {group("Orders", shown.orders, 0)}
              {group("Customers", shown.customers, shown.orders.length)}
              {group(
                "Products",
                shown.products,
                shown.orders.length + shown.customers.length,
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------ activity bell

export function AdminBell({
  entries,
  unseen,
}: {
  entries: ActivityEntry[];
  unseen: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(!unseen);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Recent activity"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((o) => !o);
          setSeen(true);
        }}
        className="relative grid size-9 place-items-center text-navy transition-colors hover:bg-[#f2f4f7]"
      >
        <Icon name="bell" size={19} />
        {!seen && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 size-1.5 bg-[#c2410c]"
          />
        )}
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute top-full right-0 z-40 mt-1 w-80 animate-[search-pop_0.2s_ease-out] border border-[#e2e6ec] bg-white shadow-[0_16px_40px_-16px_rgb(11_42_91/0.35)]"
        >
          <p className="border-b border-[#e2e6ec] px-4 py-3 text-[13px] font-medium text-navy">
            Latest activity
          </p>
          <ul className="max-h-80 overflow-y-auto" data-lenis-prevent>
            {entries.map((a, i) => (
              <li
                key={`${a.at}-${i}`}
                className="border-b border-[#eef1f5] px-4 py-2.5 text-xs/5 last:border-b-0"
              >
                <span className="font-medium text-navy">{a.who}</span>{" "}
                <span className="text-body">{a.what}</span>
                <span className="block text-[11px] text-muted">
                  {new Date(a.at).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/admin/staff#activity"
            onClick={() => setOpen(false)}
            className="block border-t border-[#e2e6ec] px-4 py-2.5 text-xs font-medium text-navy hover:underline"
          >
            Full activity log
          </Link>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------- filter bar

export type FilterDef = {
  name: string;
  label: string;
  options: { value: string; label: string }[];
};

// Search and drop-down filters for a list. They live in the URL (?q=&type=)
// so a filtered list can be shared or reloaded; the server renders it.
export function FilterBar({
  search,
  filters,
  children,
}: {
  search?: string;
  filters?: FilterDef[];
  children?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    startTransition(() =>
      router.replace(`${pathname}${next.size ? `?${next}` : ""}`, {
        scroll: false,
      }),
    );
  };

  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const timer = window.setTimeout(() => update({ q: q.trim() }), 300);
    return () => window.clearTimeout(timer);
    // update reads params, which change with q's own update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 px-5 py-4 transition-opacity ${pending ? "opacity-70" : ""}`}
    >
      {search !== undefined && (
        <div className="relative w-full sm:w-64">
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={search}
            placeholder={search}
            className="h-10 w-full border border-[#d5dbe3] bg-white pr-3 pl-9 text-[13px] placeholder:text-muted/80 focus:border-navy focus:outline-none"
          />
        </div>
      )}
      {filters?.map((f) => (
        <label
          key={f.name}
          className="relative flex h-10 cursor-pointer items-center gap-1.5 border border-[#d5dbe3] bg-white pr-8 pl-3 text-[13px] transition-colors focus-within:border-navy hover:border-[#9aa6b6]"
        >
          <span className="text-muted">{f.label}</span>
          <select
            value={params.get(f.name) ?? ""}
            onChange={(e) => update({ [f.name]: e.target.value })}
            className="cursor-pointer appearance-none bg-transparent font-medium text-navy focus:outline-none"
          >
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Icon
            name="chevronDown"
            size={14}
            className="pointer-events-none absolute right-2.5 text-muted"
          />
        </label>
      ))}
      {children}
    </div>
  );
}
