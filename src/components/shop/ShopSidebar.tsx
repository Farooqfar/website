import type { ReactNode } from "react";
import Link from "next/link";
import SidebarGroup from "@/components/shop/SidebarGroup";
import { siteConfig } from "@/config/site";
import type { Category, Collection } from "@/lib/catalog/types";

type ShopSidebarProps = {
  categories: Category[];
  featured: Collection[];
  // Collections of the category being browsed, for "Explore Our Range"
  range: Collection[];
  activeCategory?: string;
  activeCollection?: string;
  showOffers?: boolean;
  // Extra block at the bottom (the price filter on product lists)
  children?: ReactNode;
};

function SubList({ items }: { items: { label: string; href: string; active?: boolean }[] }) {
  return (
    <ul className="mt-3 space-y-2 border-l border-gray-200 pl-3">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`block text-xs/4 transition-colors ${
              item.active ? "font-medium text-black" : "text-gray-500 hover:text-black"
            }`}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const plain = "block text-sm/5 text-gray-700 transition-colors hover:text-black";

// Left column of the category and product list pages (approved designs).
export default function ShopSidebar({
  categories,
  featured,
  range,
  activeCategory,
  activeCollection,
  showOffers = false,
  children,
}: ShopSidebarProps) {
  const { selection, discover, offers } = siteConfig.shopMenu;
  const industries = siteConfig.footer.columns.find((c) => c.title === "Industries")?.links ?? [];

  return (
    <nav aria-label="Shop" className="text-sm">
      <div className="border-b border-gray-100 pb-3">
        <p className="text-sm/5 font-semibold text-black">Our Selection</p>
        <ul className="mt-2">
          {selection.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="block text-sm/5 text-gray-600 transition-colors hover:text-black">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-7 border-b border-gray-100 py-5">
        <SidebarGroup title="Featured Collections">
          <SubList
            items={featured.map((c) => ({
              label: c.name,
              href: `/collections/${c.categorySlug}/${c.slug}`,
              active: c.slug === activeCollection,
            }))}
          />
        </SidebarGroup>
        <ul className="space-y-2">
          {discover.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={plain}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-b border-gray-100 py-5">
        <SidebarGroup title="Explore Our Products" defaultOpen>
          <SubList
            items={categories.map((c) => ({
              label: c.name,
              href: `/collections/${c.slug}`,
              active: c.slug === activeCategory,
            }))}
          />
        </SidebarGroup>
      </div>

      <div className={`space-y-7 py-5 ${showOffers || children ? "border-b border-gray-100" : ""}`}>
        <SidebarGroup title="Explore Our Industry">
          <SubList items={industries.map((l) => ({ label: l.label, href: l.href }))} />
        </SidebarGroup>
        {range.length > 0 && (
          <SidebarGroup title="Explore Our Range">
            <SubList
              items={range.map((c) => ({
                label: c.name,
                href: `/collections/${c.categorySlug}/${c.slug}`,
                active: c.slug === activeCollection,
              }))}
            />
          </SidebarGroup>
        )}
        {showOffers && (
          <SidebarGroup title="Black Friday">
            <SubList items={offers.map((l) => ({ label: l.label, href: l.href }))} />
          </SidebarGroup>
        )}
      </div>

      {children && <div className="py-6">{children}</div>}
    </nav>
  );
}
