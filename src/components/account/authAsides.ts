import type { IconName } from "@/components/ui/icon-data";

// Left-panel copy for the sign-in pages. Points describe what the site does
// (see the proposal), not claims about the business.
type Aside = { image: string; eyebrow: string; title: string; points: { icon: IconName; title: string; text: string }[] };

export const customerAside: Aside = {
  image: "/images/home/hero-denim.webp",
  eyebrow: "Your A&N account",
  title: "Order, track and reorder in one place",
  points: [
    { icon: "history", title: "Order history", text: "Every order with its invoice and tracking" },
    { icon: "reorder", title: "Reorder in one click", text: "Put a past order back in your basket" },
    { icon: "mapPoint", title: "Saved addresses", text: "Checkout without typing them again" },
    { icon: "heart", title: "Saved products", text: "Keep a list of what you buy most" },
  ],
};

export const tradeAside: Aside = {
  image: "/images/home/sector-manufacturing.webp",
  eyebrow: "B2B trade portal",
  title: "Trade prices and terms for your production",
  points: [
    { icon: "tag", title: "Your trade prices", text: "Shown on every product once you sign in" },
    { icon: "wallet", title: "Pay on account", text: "30-day terms within your credit limit" },
    { icon: "list", title: "Quick order", text: "Order by SKU or paste a list" },
    { icon: "document", title: "Quotes and invoices", text: "Download PDFs and track every quote" },
  ],
};
