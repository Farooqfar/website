import type { PortalLink } from "@/components/portal/PortalNav";

export const tradeLinks: PortalLink[] = [
  { label: "Dashboard", href: "/trade", icon: "overview", exact: true },
  { label: "Quick order", href: "/trade/quick-order", icon: "list" },
  { label: "Orders", href: "/trade/orders", icon: "box" },
  { label: "Quotes", href: "/trade/quotes", icon: "clipboardCheck" },
  { label: "Invoices", href: "/trade/invoices", icon: "document" },
  { label: "Account", href: "/trade/account", icon: "settings" },
];

export const accountLinks: PortalLink[] = [
  { label: "Overview", href: "/account", icon: "overview", exact: true },
  { label: "Orders", href: "/account/orders", icon: "box" },
  { label: "Saved products", href: "/account/saved", icon: "heart" },
  { label: "Details and addresses", href: "/account/details", icon: "settings" },
];
