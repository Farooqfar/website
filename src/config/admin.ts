import type { IconName } from "@/components/ui/icon-data";
import type { AdminArea, StaffRole } from "@/lib/store/types";

// The admin dashboard's navigation, role permissions and email switches.
// Shared by the server (permission checks) and the browser (sidebar, role
// table), so keep it free of server-only imports.

export type Access = "change" | "view" | "none";

// What each role can do, from the proposal's role table (Staff and roles)
export const roleAccess: Record<StaffRole, Record<AdminArea, Access>> = {
  super_admin: {
    orders: "change",
    quotes: "change",
    products: "change",
    pricing: "change",
    customers: "change",
    content: "change",
    ai: "change",
    reports: "change",
    settings: "change",
    staff: "change",
  },
  product_manager: {
    orders: "none",
    quotes: "view",
    products: "change",
    pricing: "change",
    customers: "none",
    content: "view",
    ai: "none",
    reports: "view",
    settings: "none",
    staff: "none",
  },
  order_manager: {
    orders: "change",
    quotes: "change",
    products: "view",
    pricing: "view",
    customers: "change",
    content: "none",
    ai: "none",
    reports: "view",
    settings: "view",
    staff: "none",
  },
  marketing_manager: {
    orders: "view",
    quotes: "none",
    products: "view",
    pricing: "none",
    customers: "none",
    content: "change",
    ai: "view",
    reports: "view",
    settings: "none",
    staff: "none",
  },
  ai_manager: {
    orders: "view",
    quotes: "none",
    products: "view",
    pricing: "none",
    customers: "none",
    content: "view",
    ai: "change",
    reports: "view",
    settings: "none",
    staff: "none",
  },
};

export const areaLabels: Record<AdminArea, string> = {
  orders: "Orders and refunds",
  quotes: "Quotations",
  products: "Products and 3D models",
  pricing: "Pricing",
  customers: "Customers and approvals",
  content: "Content and coupons",
  ai: "AI assistants",
  reports: "Reports",
  settings: "Payments, shipping, VAT",
  staff: "Staff and roles",
};

export const canView = (role: StaffRole, area: AdminArea) => roleAccess[role][area] !== "none";
export const canChange = (role: StaffRole, area: AdminArea) => roleAccess[role][area] === "change";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: IconName;
  area: AdminArea | null; // null: everyone
  count?: "orders" | "quotes" | "customers";
};

export const adminNav: { title: string | null; items: AdminNavItem[] }[] = [
  { title: null, items: [{ label: "Overview", href: "/admin", icon: "overview", area: null }] },
  {
    title: "Sales",
    items: [
      { label: "Orders", href: "/admin/orders", icon: "cart", area: "orders", count: "orders" },
      { label: "Quotations", href: "/admin/quotations", icon: "document", area: "quotes", count: "quotes" },
      { label: "Customers", href: "/admin/customers", icon: "users", area: "customers", count: "customers" },
      { label: "Pricing", href: "/admin/pricing", icon: "priceTag", area: "pricing" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { label: "Products", href: "/admin/products", icon: "box", area: "products" },
      { label: "Categories", href: "/admin/categories", icon: "layers", area: "products" },
      { label: "3D models", href: "/admin/models", icon: "routing", area: "products" },
      { label: "Content", href: "/admin/content", icon: "notebook", area: "content" },
    ],
  },
  {
    title: "Insight",
    items: [
      { label: "AI assistants", href: "/admin/ai", icon: "chat", area: "ai" },
      { label: "Reports", href: "/admin/reports", icon: "chart", area: "reports" },
    ],
  },
  {
    title: "Admin",
    items: [
      { label: "Staff and roles", href: "/admin/staff", icon: "shieldUser", area: "staff" },
      { label: "Payments and VAT", href: "/admin/payments", icon: "card", area: "settings" },
      { label: "Shipping zones", href: "/admin/shipping", icon: "delivery", area: "settings" },
      { label: "Settings", href: "/admin/settings", icon: "settings", area: "settings" },
    ],
  },
];

// Emails the store sends. Keys match settings.notifications.
export const staffEmails: { key: string; label: string; to: string }[] = [
  { key: "staffNewOrder", label: "New order", to: "Orders email" },
  { key: "staffNewQuote", label: "New quote request", to: "Orders email" },
  { key: "staffTradeApplication", label: "Trade account to approve", to: "Super admins" },
  { key: "staffLowStock", label: "Stock below reorder level", to: "Product managers" },
  { key: "staffAiHandover", label: "Customer asks the AI for a person", to: "Hand-over email" },
  { key: "staffDailySummary", label: "Daily sales summary at 7:00", to: "Super admins" },
];

export const customerEmails: { key: string; label: string; note: string }[] = [
  { key: "customerConfirmation", label: "Order confirmation with invoice", note: "Sent when payment clears" },
  { key: "customerDispatched", label: "Dispatched, with tracking", note: "Sent when the order ships" },
  { key: "customerQuoteReady", label: "Quote ready to accept", note: "Includes a link to accept" },
  { key: "customerTradeApproved", label: "Trade account approved", note: "With their price list" },
  { key: "customerPaymentReminder", label: "Payment reminder", note: "Pay on account only" },
  { key: "customerBasketReminder", label: "Basket reminder", note: "Only with marketing consent" },
];

export const ADMIN_PAGE_SIZE = 10;
