import "server-only";
import { randomUUID } from "node:crypto";
import { getProduct, getProductSummaries, salesChannels } from "@/lib/catalog/service";
import { choiceExtra, lineTotalFor, priceTiers, roundMoney, unitPriceFor, vatOf, withExtra } from "@/lib/catalog/pricing";
import type { Product } from "@/lib/catalog/types";
import { quantityWithUnit } from "@/lib/format";
import { ApiError } from "@/lib/server/security";
import { csrfTokenFor, type SessionData, type StoredLine } from "@/lib/server/session";
import { discountIn, readStore } from "@/lib/server/store";
import {
  COMPARE_LIMIT,
  type AccountSummary,
  type Basket,
  type BasketLine,
  type Selection,
  type SessionState,
} from "@/lib/session/types";

// Basket, saved list and compare list rules. Prices and option labels always
// come from the catalogue here, never from the browser.

const MAX_LINES = 50;

type OptionGroup = { key: keyof Selection; label: string; required: boolean };

// The zip configurator. Every other range lists its own choices on the
// product (product.choices).
const optionGroups: OptionGroup[] = [
  { key: "colour", label: "Tape colour", required: true },
  { key: "rollWidth", label: "Roll width of teeth", required: true },
  { key: "rollQuantity", label: "Roll quantity", required: true },
  { key: "slider", label: "Roll sliders", required: true },
  { key: "sliderQuantity", label: "Slider qty", required: false },
  { key: "topStopper", label: "Top stoppers", required: false },
  { key: "bottomStopper", label: "Bottom stoppers", required: false },
];

function choicesFor(product: Product, key: keyof Selection): { value: string; label: string }[] {
  const o = product.options;
  if (!o) return [];
  switch (key) {
    case "colour":
      return o.colours.map((c) => ({ value: c.code, label: `${c.code} ${c.name}` }));
    case "rollWidth":
      return o.rollWidths;
    case "rollQuantity":
      return o.rollQuantities;
    case "slider":
      return o.sliders;
    case "sliderQuantity":
      return o.sliderQuantities;
    case "topStopper":
      return o.topStoppers;
    case "bottomStopper":
      return o.bottomStoppers;
    default:
      return [];
  }
}

// Checks a configurator selection and returns it cleaned, with readable
// labels. Throws a 422 that names the missing or unknown fields.
export function validateSelection(product: Product, selection: Selection) {
  const clean: Selection = {};
  const details: string[] = [];
  const fields: Record<string, string[]> = {};

  if (product.choices) {
    for (const group of product.choices.groups) {
      const value = selection[group.key];
      if (!value) {
        if (group.required) fields[group.key] = [`Choose ${group.label.toLowerCase()}`];
        continue;
      }
      const choice = group.choices.find((c) => c.value === value);
      if (!choice) {
        fields[group.key] = [`That ${group.label.toLowerCase()} isn't available`];
        continue;
      }
      clean[group.key] = value;
      details.push(`${group.label}: ${group.key === "colour" ? `${choice.value} ${choice.label}` : choice.label}`);
    }
  } else if (!product.options) {
    if (Object.keys(selection).length) fields.selection = ["This product has no options"];
  } else {
    for (const group of optionGroups) {
      const value = selection[group.key];
      if (!value) {
        if (group.required) fields[group.key] = [`Choose ${group.label.toLowerCase()}`];
        continue;
      }
      const choice = choicesFor(product, group.key).find((c) => c.value === value);
      if (!choice) {
        fields[group.key] = [`That ${group.label.toLowerCase()} isn't available`];
        continue;
      }
      clean[group.key] = value;
      details.push(`${group.label}: ${choice.label}`);
    }
  }

  if (Object.keys(fields).length) {
    throw new ApiError(422, "invalid_selection", "Finish choosing the options first.", fields);
  }
  return { selection: clean, details };
}

export async function requireProduct(slug: string) {
  const product = await getProduct(slug);
  if (!product) throw new ApiError(404, "not_found", "We couldn't find that product.");
  return product;
}

export function assertQuantity(product: Product, quantity: number) {
  if (quantity < product.minOrder) {
    throw new ApiError(
      422,
      "below_minimum",
      `The minimum order is ${quantityWithUnit(product.minOrder, product.unit)}.`,
      { quantity: [`Minimum ${quantityWithUnit(product.minOrder, product.unit)}`] },
    );
  }
}

const sameSelection = (a: Selection, b: Selection) =>
  JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

// Staff can sell a product to retail shoppers only, trade accounts only, or both
async function assertSoldTo(session: SessionData, slug: string) {
  const channels = await salesChannels(slug);
  const buyer = session.customerId ? (await readStore()).customers.find((c) => c.id === session.customerId) : undefined;
  const trade = buyer?.type === "trade" && buyer.status === "active";
  if (trade && !channels.trade) {
    throw new ApiError(422, "not_sold", "This product isn't sold online to trade accounts. Ask us for a quote.");
  }
  if (!trade && !channels.retail) {
    throw new ApiError(422, "trade_only", "This product is sold to trade accounts only. Sign in to your trade account to order it.");
  }
}

export async function addToBasket(session: SessionData, slug: string, quantity: number, selection: Selection) {
  const product = await requireProduct(slug);
  await assertSoldTo(session, slug);
  const checked = validateSelection(product, selection);
  const existing = session.basket.find((l) => l.slug === slug && sameSelection(l.selection, checked.selection));
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  assertQuantity(product, nextQuantity);
  if (existing) {
    existing.quantity = Math.min(nextQuantity, 100_000);
  } else {
    if (session.basket.length >= MAX_LINES) {
      throw new ApiError(422, "basket_full", `Your basket can hold ${MAX_LINES} lines. Request a quote for bigger orders.`);
    }
    session.basket.push({ id: randomUUID(), slug, quantity, selection: checked.selection });
  }
}

export async function updateBasketLine(session: SessionData, lineId: string, quantity: number) {
  const line = session.basket.find((l) => l.id === lineId);
  if (!line) throw new ApiError(404, "not_found", "That item is no longer in your basket.");
  if (quantity === 0) {
    session.basket = session.basket.filter((l) => l.id !== lineId);
    return;
  }
  assertQuantity(await requireProduct(line.slug), quantity);
  line.quantity = quantity;
}

export function removeBasketLine(session: SessionData, lineId: string) {
  session.basket = session.basket.filter((l) => l.id !== lineId);
}

export async function toggleSaved(session: SessionData, slug: string) {
  await requireProduct(slug);
  session.saved = session.saved.includes(slug)
    ? session.saved.filter((s) => s !== slug)
    : [...session.saved, slug].slice(-100);
}

export async function changeCompare(
  session: SessionData,
  change: { action: "add" | "remove"; slug: string } | { action: "clear" },
) {
  if (change.action === "clear") {
    session.compare = [];
    return;
  }
  if (change.action === "remove") {
    session.compare = session.compare.filter((s) => s !== change.slug);
    return;
  }
  await requireProduct(change.slug);
  if (session.compare.includes(change.slug)) return;
  if (session.compare.length >= COMPARE_LIMIT) {
    throw new ApiError(422, "compare_full", `You can compare up to ${COMPARE_LIMIT} products. Remove one first.`);
  }
  session.compare = [...session.compare, change.slug];
}

// A price agreed with this customer for this product (Pricing in the admin)
// wins over every price list while it's valid
async function agreedPrice(customerId: string | undefined, slug: string): Promise<number | null> {
  if (!customerId) return null;
  const now = Date.now();
  const deal = (await readStore()).customerPrices.find(
    (p) => p.customerId === customerId && p.slug === slug && (!p.validUntil || new Date(p.validUntil).getTime() > now),
  );
  return deal ? deal.price : null;
}

async function buildLine(line: StoredLine, discount: number, customerId?: string): Promise<BasketLine | null> {
  const product = await getProduct(line.slug);
  if (!product) return null;
  const agreed = await agreedPrice(customerId, product.slug);
  // A wider tape or longer cone adds its extra to every tier
  const tiers = priceTiers(withExtra(product.tiers, choiceExtra(product.choices, line.selection)), discount);
  const { details } = (() => {
    try {
      return validateSelection(product, line.selection);
    } catch {
      return { details: [] as string[] };
    }
  })();
  return {
    id: line.id,
    slug: product.slug,
    name: product.name,
    image: product.image,
    unit: product.unit,
    quantity: line.quantity,
    unitPrice: agreed ?? unitPriceFor(tiers, line.quantity),
    lineTotal: agreed !== null ? roundMoney(agreed * line.quantity) : lineTotalFor(tiers, line.quantity),
    selection: line.selection,
    details,
  };
}

export async function buildBasket(lines: StoredLine[], discount = 0, customerId?: string): Promise<Basket> {
  const built = (await Promise.all(lines.map((l) => buildLine(l, discount, customerId)))).filter(
    (l): l is BasketLine => l !== null,
  );
  const subtotal = roundMoney(built.reduce((sum, l) => sum + l.lineTotal, 0));
  const vat = vatOf(subtotal);
  return { lines: built, count: built.length, subtotal, vat, total: roundMoney(subtotal + vat) };
}

export async function accountSummary(customerId: string | undefined): Promise<AccountSummary | null> {
  if (!customerId) return null;
  const data = await readStore();
  const c = data.customers.find((x) => x.id === customerId);
  if (!c || c.status === "rejected" || c.status === "suspended") return null;
  return {
    name: c.name,
    firstName: c.name.split(/\s+/)[0] ?? c.name,
    email: c.email,
    company: c.company,
    type: c.type,
    status: c.status,
    emailVerified: c.emailVerified,
    priceList: c.priceList,
    discount: c.type === "trade" && c.status === "active" ? discountIn(data, c.priceList) : 0,
    terms: c.terms,
  };
}

export async function toSessionState(session: SessionData): Promise<SessionState> {
  const account = await accountSummary(session.customerId);
  return {
    csrfToken: csrfTokenFor(session),
    account,
    basket: await buildBasket(session.basket, account?.discount ?? 0, account ? session.customerId : undefined),
    saved: session.saved,
    compare: await getProductSummaries(session.compare),
    preferences: session.preferences,
  };
}
