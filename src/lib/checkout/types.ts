import type { PaymentMethod, Zone } from "@/lib/store/types";

// What POST /api/checkout/totals returns: the order priced for one
// delivery country. Shared by the server (lib/server/checkout.ts) and the
// checkout page.

export type CheckoutRate = { id: string; label: string; eta: string; price: number; regular: number; free: boolean };
export type PaymentOption = { method: PaymentMethod; available: boolean; reason?: string };

export type CheckoutQuote = {
  country: string;
  countryName: string;
  zone: Zone;
  deliverable: boolean;
  rates: CheckoutRate[];
  rateId: string | null;
  subtotal: number; // goods, ex VAT, after the trade price list
  discount: number;
  coupon: { code: string; description: string; freeShipping: boolean } | null;
  couponError?: string;
  shipping: number;
  vatRate: number;
  vat: number;
  total: number;
  zeroRated: boolean;
  freeDelivery: { over: number; remaining: number } | null;
  minOrder: { value: number; met: boolean };
  payments: PaymentOption[];
  credit: { limit: number; used: number; available: number } | null;
  testMode: boolean;
};
