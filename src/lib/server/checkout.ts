import "server-only";
import { roundMoney } from "@/lib/catalog/pricing";
import { formatPrice } from "@/lib/format";
import { countryName, isCountry, zoneFor } from "@/lib/geo/countries";
import { customerFor } from "@/lib/server/auth";
import { creditUsed, dueDate } from "@/lib/server/portal";
import { ApiError } from "@/lib/server/security";
import type { SessionData } from "@/lib/server/session";
import { accountSummary, assertQuantity, buildBasket, requireProduct } from "@/lib/server/shop";
import { readStore, type StoreData } from "@/lib/server/store";
import type { Basket } from "@/lib/session/types";
import type { CheckoutQuote, CheckoutRate, PaymentOption } from "@/lib/checkout/types";
import type { Coupon, Customer, PaymentMethod } from "@/lib/store/types";

// Checkout pricing. Everything the order costs is worked out here from the
// session's basket and the store's settings, never from the browser:
// trade price list, discount code, delivery zone and rate, free-delivery
// threshold, VAT and the minimum order value. GET-like totals and the final
// order both call priceCheckout, so the summary the shopper sees is the
// amount they are charged.

// Card, wallet and PayPal payments run in test mode until a payment provider
// is connected (weeks 3–9): no money moves. In production they stay off.
export const PAYMENTS_TEST_MODE = process.env.NODE_ENV !== "production";
const ONLINE: PaymentMethod[] = ["card", "apple_pay", "google_pay", "paypal"];

type CouponResult = { discount: number; freeShipping: boolean; coupon: Coupon | null; error?: string };

function applyCoupon(
  data: StoreData,
  code: string | undefined,
  subtotal: number,
  customer: Customer | null,
  email: string | undefined,
): CouponResult {
  const none = { discount: 0, freeShipping: false, coupon: null };
  if (!code) return none;
  const coupon = data.coupons.find((c) => c.code === code);
  const fail = (error: string): CouponResult => ({ ...none, error });
  if (!coupon || !coupon.active) return fail("That code isn't valid. Check it and try again.");
  if (coupon.endsAt && new Date(coupon.endsAt).getTime() < Date.now()) return fail("That code has expired.");
  const trade = customer?.type === "trade" && customer.status === "active";
  if (coupon.audience === "trade" && !trade) return fail("That code is for trade accounts. Sign in to your trade account to use it.");
  if (coupon.audience === "retail" && trade) return fail("That code is for retail orders.");
  if (coupon.audience === "new") {
    const address = (customer?.email ?? email ?? "").toLowerCase();
    const ordered = data.orders.some(
      (o) => (customer && o.customer.userId === customer.id) || (address && o.customer.email.toLowerCase() === address),
    );
    if (ordered) return fail("That code is for a first order.");
  }
  if (subtotal < coupon.minSpend) return fail(`Spend ${formatPrice(coupon.minSpend)} ex. VAT or more to use that code.`);

  const discount =
    coupon.kind === "percent"
      ? roundMoney((subtotal * coupon.value) / 100)
      : coupon.kind === "fixed"
        ? Math.min(coupon.value, subtotal)
        : 0;
  return { discount, freeShipping: coupon.kind === "free_shipping", coupon };
}

function paymentOptions(data: StoreData, customer: Customer | null, total: number, credit: CheckoutQuote["credit"], held: boolean): PaymentOption[] {
  const { payments } = data.settings;
  const enabled: Record<PaymentMethod, boolean> = {
    card: payments.card,
    apple_pay: payments.wallets,
    google_pay: payments.wallets,
    paypal: payments.paypal,
    bank_transfer: payments.bankTransfer,
    account: payments.account && !!credit,
  };
  const options: PaymentOption[] = [];
  for (const method of ["account", "card", "apple_pay", "google_pay", "paypal", "bank_transfer"] as PaymentMethod[]) {
    if (!enabled[method]) continue;
    if (ONLINE.includes(method) && !PAYMENTS_TEST_MODE) {
      options.push({ method, available: false, reason: "Opens soon" });
    } else if (method === "account" && held) {
      options.push({ method, available: false, reason: "An invoice is more than 14 days overdue. Pay it to order on account again" });
    } else if (method === "account" && credit && total > credit.available) {
      options.push({ method, available: false, reason: `Over your available credit of ${formatPrice(credit.available)}` });
    } else {
      options.push({ method, available: true });
    }
  }
  // Trade accounts on card terms see how to get 30-day terms
  if (payments.account && !credit && customer?.type === "trade" && customer.status === "active") {
    options.push({ method: "account", available: false, reason: "Ask us about 30-day terms" });
  }
  return options;
}

export async function priceCheckout(
  session: SessionData,
  input: { country: string; rateId?: string; coupon?: string; email?: string },
): Promise<{ quote: CheckoutQuote; basket: Basket; customer: Customer | null }> {
  const store = await readStore();
  const customer = session.customerId ? await customerFor(session.customerId) : null;
  const trade = customer?.type === "trade" && customer.status === "active";
  // The same trade price list the basket and product pages show
  const account = await accountSummary(session.customerId);
  const basket = await buildBasket(session.basket, account?.discount ?? 0, account ? session.customerId : undefined);

  const country = isCountry(input.country) ? input.country : "GB";
  const zone = zoneFor(country);
  const zoneDef = store.shipping.find((z) => z.id === zone && z.active);

  const subtotal = basket.subtotal;
  const applied = applyCoupon(store, input.coupon, subtotal, customer, input.email);
  const goods = roundMoney(subtotal - applied.discount);

  const freeOver = zoneDef?.freeOver ?? null;
  const rates: CheckoutRate[] = (zoneDef?.rates ?? []).map((r) => {
    const free = r.id === "standard" && ((freeOver !== null && goods >= freeOver) || applied.freeShipping);
    return { id: r.id, label: r.label, eta: r.eta, regular: r.price, price: free ? 0 : r.price, free };
  });
  const rate = rates.find((r) => r.id === input.rateId) ?? rates[0] ?? null;
  const shipping = rate?.price ?? 0;

  // UK deliveries carry UK VAT. Goods sent outside the UK are zero-rated
  // exports; the destination's import taxes are the buyer's to pay.
  const zeroRated = zone !== "uk";
  const vatRate = zeroRated ? 0 : store.settings.vatRate;
  const vat = roundMoney((goods + shipping) * vatRate);
  const total = roundMoney(goods + shipping + vat);

  const minValue = trade ? store.settings.minOrderValue : store.settings.retailMinOrderValue;

  const ownOrders = customer ? store.orders.filter((o) => o.customer.userId === customer.id) : [];
  let credit: CheckoutQuote["credit"] = null;
  if (trade && customer && customer.terms === "30-days" && customer.creditLimit > 0) {
    const used = roundMoney(creditUsed(ownOrders));
    credit = { limit: customer.creditLimit, used, available: Math.max(0, roundMoney(customer.creditLimit - used)) };
  }
  // Payments and VAT > "Hold new orders when overdue": an invoice more than
  // 14 days past its due date stops pay on account until it is paid
  const held =
    !!credit &&
    !!customer &&
    store.settings.holdWhenOverdue &&
    ownOrders.some((o) => {
      const due = o.payment.status === "on_account" ? dueDate(o) : null;
      return !!due && Date.now() - new Date(due).getTime() > 14 * 86_400_000;
    });

  const quote: CheckoutQuote = {
    country,
    countryName: countryName(country),
    zone,
    deliverable: !!zoneDef && rates.length > 0,
    rates,
    rateId: rate?.id ?? null,
    subtotal,
    discount: applied.discount,
    coupon: applied.coupon
      ? { code: applied.coupon.code, description: applied.coupon.description, freeShipping: applied.freeShipping }
      : null,
    couponError: applied.error,
    shipping,
    vatRate,
    vat,
    total,
    zeroRated,
    freeDelivery:
      freeOver !== null && rate?.id === "standard" && !rate.free ? { over: freeOver, remaining: roundMoney(freeOver - goods) } : null,
    minOrder: { value: minValue, met: subtotal >= minValue },
    payments: paymentOptions(store, customer, total, credit, held),
    credit,
    testMode: PAYMENTS_TEST_MODE,
  };
  return { quote, basket, customer };
}

// Every line must still be sold and at or above its minimum order: the
// catalogue may have changed since it went in the basket
export async function assertBasketReady(session: SessionData) {
  if (session.basket.length === 0) throw new ApiError(422, "empty_basket", "Your basket is empty.");
  for (const line of session.basket) {
    const product = await requireProduct(line.slug).catch(() => {
      throw new ApiError(422, "unavailable", "Something in your basket is no longer sold. Remove it and try again.");
    });
    try {
      assertQuantity(product, line.quantity);
    } catch {
      throw new ApiError(422, "below_minimum", `${product.name} has a minimum order of ${product.minOrder}. Update the basket and try again.`);
    }
  }
}
