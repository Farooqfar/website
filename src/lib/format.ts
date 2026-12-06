import type { PriceUnit } from "@/lib/catalog/types";

const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 2,
});

export function formatPrice(amount: number) {
  return gbp.format(amount);
}

// "per metre", "each", "per pack"
export function perUnit(unit: PriceUnit) {
  return unit === "each" ? "each" : `per ${unit}`;
}

// Short form after a quantity: "10 m", "4 packs"
export function quantityWithUnit(quantity: number, unit: PriceUnit) {
  if (unit === "metre") return `${quantity} m`;
  if (unit === "each") return `${quantity}`;
  return `${quantity} ${unit}${quantity === 1 ? "" : "s"}`;
}

// "metres", "packs", for labels like "Order quantity (metres)"
export function unitPlural(unit: PriceUnit) {
  return unit === "each" ? "items" : `${unit}s`;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

// "12 Nov 2026"
export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

// "24 Dec"
export function formatShortDate(date: Date) {
  return shortDate.format(date);
}
