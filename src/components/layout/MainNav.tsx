"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type CSSProperties } from "react";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { siteConfig, type NavLink } from "@/config/site";
import type { MenuCategory } from "@/lib/catalog/types";

// Desktop navigation with drop-down panels. A panel opens when the pointer
// rests on its link or when the link gets keyboard focus, and closes when the
// pointer leaves (after a short grace period, so crossing the gap between
// link and panel doesn't close it), on Escape, or when focus moves away.
// The panels sit inside their <li>, so Tab moves from the link into its panel.

// Made-to-order card shown in each category panel
const madeToOrder: Record<string, { title: string; href: string; art: string }> = {
  "ykk-zips": { title: "Zips cut to your length", href: "/made-to-order/zips", art: "/images/home/illustrations/ykk-zips.svg" },
  "coats-threads": { title: "Threads matched to your colour card", href: "/made-to-order/threads", art: "/images/home/illustrations/coats-threads.svg" },
  velcro: { title: "Hook and loop cut to size", href: "/made-to-order/velcro", art: "/images/home/illustrations/velcro.svg" },
  ribbons: { title: "Ribbons in your colours", href: "/made-to-order/ribbons", art: "/images/home/illustrations/ribbons.svg" },
};

const CLOSE_DELAY = 140;

export default function MainNav({ menus }: { menus: MenuCategory[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>());

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const show = (key: string | null) => {
    cancelClose();
    setOpen(key);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY);
  };

  const panelFor = (link: NavLink) => {
    if (!link.menu) return null;
    if (link.menu === "about") return "about";
    return menus.find((m) => m.slug === link.menu) ?? null;
  };

  return (
    <nav aria-label="Main" className="hidden xl:block" onKeyDown={(e) => {
      if (e.key === "Escape" && open) {
        linkRefs.current.get(open)?.focus();
        setOpen(null);
      }
    }}>
      <ul className="flex items-center gap-5 text-sm/[1.4] font-medium whitespace-nowrap text-navy min-[1440px]:gap-7">
        {siteConfig.nav.map((link) => {
          const panel = panelFor(link);
          const key = link.href;
          const isOpen = open === key;
          const current = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li
              key={key}
              onPointerEnter={() => (panel ? show(key) : show(null))}
              onPointerLeave={panel ? scheduleClose : undefined}
              onFocus={() => (panel ? show(key) : show(null))}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) scheduleClose();
              }}
            >
              <Link
                ref={(node) => {
                  if (node) linkRefs.current.set(key, node);
                }}
                href={link.href}
                aria-current={current ? "page" : undefined}
                aria-expanded={panel ? isOpen : undefined}
                onClick={() => setOpen(null)}
                className={`relative flex h-22 items-center gap-1 ${current || isOpen ? "after:scale-x-100" : "after:scale-x-0"} after:absolute after:inset-x-0 after:bottom-[30px] after:h-px after:origin-left after:bg-navy after:transition-transform after:duration-300 hover:after:scale-x-100`}
              >
                {link.label}
                {panel && (
                  <Icon
                    name="chevronDown"
                    size={12}
                    className={`hidden transition-transform duration-300 min-[1440px]:block ${isOpen ? "rotate-180" : ""}`}
                  />
                )}
              </Link>

              {panel && (
                <div
                  className={`absolute inset-x-0 top-full z-40 border-t border-line bg-white shadow-[0_24px_40px_-24px_rgb(11_42_91/0.28)] transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
                  }`}
                  onPointerEnter={cancelClose}
                >
                  {panel === "about" ? (
                    <AboutPanel open={isOpen} onNavigate={() => setOpen(null)} />
                  ) : (
                    <CategoryPanel menu={panel} open={isOpen} onNavigate={() => setOpen(null)} />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Dims the page under an open panel; moving onto it closes the panel */}
      <div
        aria-hidden="true"
        onPointerEnter={() => setOpen(null)}
        className={`absolute inset-x-0 top-full z-30 h-screen bg-navy/15 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
    </nav>
  );
}

// Items slide in one after another when their panel opens
function stagger(open: boolean, index: number): CSSProperties {
  return { transitionDelay: open ? `${80 + index * 35}ms` : "0ms" };
}
const item = (open: boolean) =>
  `transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`;

function CategoryPanel({ menu, open, onNavigate }: { menu: MenuCategory; open: boolean; onNavigate: () => void }) {
  const mto = madeToOrder[menu.slug];
  const shopAll = `/collections/${menu.slug}`;
  return (
    <Container className="grid grid-cols-[240px_1fr_300px] gap-10 py-8 whitespace-normal">
      <div className={item(open)} style={stagger(open, 0)}>
        <p className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Shop</p>
        <p className="mt-3 text-2xl/8 font-light text-navy">{menu.name}</p>
        <p className="mt-3 line-clamp-4 text-[13px]/5 font-normal text-body">{menu.description}</p>
        <Link
          href={shopAll}
          onClick={onNavigate}
          className="group/all mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-navy underline decoration-1 underline-offset-4"
        >
          Shop all {menu.name}
          <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover/all:translate-x-1" />
        </Link>
      </div>

      <ul className="grid content-start gap-x-4 gap-y-1 sm:grid-cols-2">
        {menu.collections.map((c, i) => (
          <li key={c.slug} className={item(open)} style={stagger(open, i + 1)}>
            <Link
              href={c.href}
              onClick={onNavigate}
              className="group/item flex items-center gap-4 p-2.5 transition-colors duration-200 hover:bg-surface"
            >
              <span className="relative size-14 shrink-0 overflow-hidden bg-surface">
                <Image
                  src={c.image.src}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover transition-transform duration-500 group-hover/item:scale-110"
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm/5 font-medium text-navy">{c.name}</span>
                <span className="mt-0.5 block truncate text-xs/4 font-normal text-muted">{c.description}</span>
              </span>
            </Link>
          </li>
        ))}
        {menu.collections.length < 3 && (
          <li className={item(open)} style={stagger(open, menu.collections.length + 1)}>
            <Link
              href="/collections/master-colour-cards"
              onClick={onNavigate}
              className="group/item flex items-center gap-4 p-2.5 transition-colors duration-200 hover:bg-surface"
            >
              <span className="grid size-14 shrink-0 place-items-center bg-surface text-navy">
                <Icon name="palette" size={22} />
              </span>
              <span>
                <span className="block text-sm/5 font-medium text-navy">Master colour cards</span>
                <span className="mt-0.5 block text-xs/4 font-normal text-muted">Match shades before you order</span>
              </span>
            </Link>
          </li>
        )}
      </ul>

      {mto ? (
        <Link
          href={mto.href}
          onClick={onNavigate}
          className={`group/mto relative flex flex-col justify-between overflow-hidden bg-[#f2f4f7] p-6 ${item(open)}`}
          style={stagger(open, 2)}
        >
          <span>
            <span className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Made to order</span>
            <span className="mt-2 block text-lg/6 font-normal text-navy">{mto.title}</span>
          </span>
          <Image
            src={mto.art}
            alt=""
            width={140}
            height={110}
            className="mx-auto my-3 h-[96px] w-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/mto:-translate-y-1.5 group-hover/mto:-rotate-3"
          />
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-navy underline decoration-1 underline-offset-4">
            Tell us your specification
            <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover/mto:translate-x-1" />
          </span>
        </Link>
      ) : (
        <div />
      )}
    </Container>
  );
}

function AboutPanel({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { aboutMenu } = siteConfig;
  return (
    <Container className="grid grid-cols-[240px_1fr_300px] gap-10 py-8 whitespace-normal">
      <div className={item(open)} style={stagger(open, 0)}>
        <p className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Company</p>
        <p className="mt-3 text-2xl/8 font-light text-navy">{aboutMenu.title}</p>
        <p className="mt-3 text-[13px]/5 font-normal text-body">{aboutMenu.text}</p>
      </div>
      <ul className="grid content-start gap-x-4 gap-y-1 sm:grid-cols-2">
        {aboutMenu.links.map((l, i) => (
          <li key={l.href} className={item(open)} style={stagger(open, i + 1)}>
            <Link
              href={l.href}
              onClick={onNavigate}
              className="group/item flex items-center gap-4 p-2.5 transition-colors duration-200 hover:bg-surface"
            >
              <span className="grid size-12 shrink-0 place-items-center bg-surface text-navy transition-colors duration-300 group-hover/item:bg-navy group-hover/item:text-white">
                <Icon name={l.icon as IconName} size={20} />
              </span>
              <span>
                <span className="block text-sm/5 font-medium text-navy">{l.label}</span>
                <span className="mt-0.5 block text-xs/4 font-normal text-muted">{l.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={aboutMenu.feature.link.href}
        onClick={onNavigate}
        className={`group/f relative block min-h-[220px] overflow-hidden ${item(open)}`}
        style={stagger(open, 2)}
      >
        <Image
          src={aboutMenu.feature.image}
          alt=""
          fill
          sizes="300px"
          className="object-cover transition-transform duration-700 group-hover/f:scale-105"
        />
        <span className="absolute inset-0 bg-linear-to-t from-navy/85 via-navy/25 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 p-5 text-white">
          <span className="block text-2xl/7 font-light">{aboutMenu.feature.title}</span>
          <span className="mt-1 block text-xs/5 text-white/80">{aboutMenu.feature.text}</span>
          <span className="mt-3 inline-flex items-center gap-2 text-[13px] font-semibold underline decoration-1 underline-offset-4">
            {aboutMenu.feature.link.label}
            <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover/f:translate-x-1" />
          </span>
        </span>
      </Link>
    </Container>
  );
}
