"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { useAuth, useSession } from "@/hooks/useShop";

export type PortalLink = { label: string; href: string; icon: IconName; exact?: boolean };

const priceListLabel: Record<string, string> = {
  retail: "Retail prices",
  "trade-standard": "Trade standard prices",
  "trade-gold": "Trade gold prices",
};

// Sidebar of the customer account and the trade portal. Below lg it turns
// into a row of tabs that scrolls sideways.
export default function PortalNav({ links, title }: { links: PortalLink[]; title: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useSession();
  const logout = useAuth<Record<string, never>>("/api/auth/logout");
  const account = data?.account;
  const isActive = (l: PortalLink) => (l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`));

  return (
    <aside className="border-b border-[#e2e6ec] lg:sticky lg:top-6 lg:self-start lg:border-r lg:border-b-0 lg:pr-6">
      <div className="hidden pb-6 lg:block">
        <p className="text-[11px]/4 font-semibold tracking-[0.2em] text-muted uppercase">{title}</p>
        <p className="mt-2 truncate text-lg/6 font-medium text-navy">{account ? (account.company ?? account.name) : "…"}</p>
        {account && (
          <p className="mt-1 text-[13px]/5 text-muted">
            {account.type === "trade" ? priceListLabel[account.priceList] : account.email}
          </p>
        )}
      </div>

      <nav aria-label={title}>
        <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
          {links.map((l) => {
            const on = isActive(l);
            return (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-11 items-center gap-3 px-3 text-sm transition-colors duration-200 lg:h-10 ${
                    on
                      ? "font-semibold text-navy after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-navy lg:bg-[#f2f4f7] lg:after:inset-x-auto lg:after:inset-y-1.5 lg:after:left-0 lg:after:h-auto lg:after:w-0.5"
                      : "text-body hover:bg-[#f6f8fb] hover:text-navy"
                  }`}
                >
                  <Icon name={l.icon} size={18} className={on ? "text-navy" : "text-muted"} />
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 hidden border-t border-[#e2e6ec] pt-4 lg:block">
        <Link href="/products" className="flex h-10 items-center gap-3 px-3 text-sm text-body transition-colors hover:text-navy">
          <Icon name="bag" size={18} className="text-muted" />
          Shop products
        </Link>
        <button
          type="button"
          onClick={() => logout.mutate({}, { onSuccess: () => router.replace("/") })}
          disabled={logout.isPending}
          className="flex h-10 w-full items-center gap-3 px-3 text-sm text-body transition-colors hover:text-navy disabled:opacity-50"
        >
          <Icon name="logout" size={18} className="text-muted" />
          {logout.isPending ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
