import type { PriceTier, ProductChoices } from "@/lib/catalog/types";

// Price maths shared by the server (basket totals) and the browser (the
// buy box). The server always recalculates: prices the browser sends are
// never trusted.

export const VAT_RATE = 0.2;

export const roundMoney = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function tierFor(tiers: PriceTier[], quantity: number): PriceTier {
  return (
    tiers.find((t) => quantity >= t.min && (t.max === null || quantity <= t.max)) ??
    (quantity < tiers[0].min ? tiers[0] : tiers[tiers.length - 1])
  );
}

export function unitPriceFor(tiers: PriceTier[], quantity: number) {
  return tierFor(tiers, quantity).price;
}

export function lineTotalFor(tiers: PriceTier[], quantity: number) {
  return roundMoney(unitPriceFor(tiers, quantity) * quantity);
}

// "You save £10.00": the difference against the single-unit price
export function savingFor(tiers: PriceTier[], quantity: number) {
  return roundMoney((tiers[0].price - unitPriceFor(tiers, quantity)) * quantity);
}

export function withVat(amount: number) {
  return roundMoney(amount * (1 + VAT_RATE));
}

export function vatOf(amount: number) {
  return roundMoney(amount * VAT_RATE);
}

// A trade price list takes its discount off every tier. The server applies
// it to the basket; the browser uses it to show the same prices.
export function priceTiers(tiers: PriceTier[], discount = 0): PriceTier[] {
  if (!discount) return tiers;
  return tiers.map((t) => ({ ...t, price: roundMoney(t.price * (1 - discount)) }));
}

// Some choices cost more per unit (a wider tape, a longer cone). Their extra
// goes on every tier before any trade discount.
export function choiceExtra(choices: ProductChoices | null | undefined, selection: Partial<Record<string, string | undefined>>) {
  if (!choices) return 0;
  let extra = 0;
  for (const group of choices.groups) {
    const picked = group.choices.find((c) => c.value === selection[group.key]);
    extra += picked?.extra ?? 0;
  }
  return roundMoney(extra);
}

export function withExtra(tiers: PriceTier[], extra = 0): PriceTier[] {
  if (!extra) return tiers;
  return tiers.map((t) => ({ ...t, price: roundMoney(t.price + extra) }));
}

export const discounted = (price: number, discount = 0) => (discount ? roundMoney(price * (1 - discount)) : price);

export function tierLabel(t: PriceTier) {
  return t.max === null ? `${t.min}+` : `${t.min}–${t.max}`;
}
