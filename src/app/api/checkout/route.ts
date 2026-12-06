import type { NextRequest } from "next/server";
import { checkoutSchema } from "@/lib/forms/schemas";
import { isCountry } from "@/lib/geo/countries";
import { assertBasketReady, priceCheckout } from "@/lib/server/checkout";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore, type StoreData } from "@/lib/server/store";
import { toSessionState } from "@/lib/server/shop";
import type { Order, OrderLine } from "@/lib/store/types";
import { productIn } from "@/lib/catalog/source";
import { formatPrice } from "@/lib/format";

// POST /api/checkout: places the order. Prices are worked out again here
// from the basket (the browser's totals are only a preview), the order is
// saved, the basket emptied and the shopper sent to the confirmation page.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "checkout", { limit: 10, windowMs: 10 * 60_000 });
    const input = await readJson(req, checkoutSchema);

    if (!isCountry(input.shipping.country)) {
      throw new ApiError(422, "invalid", "Choose a country.", { "shipping.country": ["Choose a country"] });
    }
    const billing = input.billingSame ? input.shipping : input.billing!;
    if (!isCountry(billing.country)) {
      throw new ApiError(422, "invalid", "Choose a country.", { "billing.country": ["Choose a country"] });
    }

    await assertBasketReady(session);
    const { quote, basket, customer } = await priceCheckout(session, {
      country: input.shipping.country,
      rateId: input.rateId,
      coupon: input.coupon,
      email: input.email,
    });

    if (!quote.deliverable) {
      throw new ApiError(422, "no_delivery", `We don't deliver to ${quote.countryName} online yet. Contact us for a quote.`);
    }
    if (quote.couponError) throw new ApiError(422, "invalid_coupon", quote.couponError, { coupon: [quote.couponError] });
    if (!quote.minOrder.met) {
      throw new ApiError(422, "below_minimum_order", `The minimum order is ${formatPrice(quote.minOrder.value)} ex. VAT. Add a little more to check out.`);
    }
    if (quote.rateId !== input.rateId) {
      throw new ApiError(409, "rates_changed", "Delivery options have changed. Check the delivery method and try again.");
    }
    const payment = quote.payments.find((p) => p.method === input.payment);
    if (!payment?.available) {
      throw new ApiError(422, "payment_unavailable", payment?.reason ?? "That payment method isn't available for this order.", {
        payment: [payment?.reason ?? "Choose another way to pay"],
      });
    }

    const rate = quote.rates.find((r) => r.id === quote.rateId)!;
    const email = customer?.email ?? input.email;
    const now = new Date().toISOString();
    const lines: OrderLine[] = basket.lines.map((l) => ({
      slug: l.slug,
      name: l.name,
      sku: "",
      image: l.image,
      unit: l.unit,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      lineTotal: l.lineTotal,
      details: l.details,
      selection: l.selection,
    }));

    const online = input.payment !== "bank_transfer" && input.payment !== "account";
    const status: Order["status"] = input.payment === "account" ? "on_account" : online ? "paid" : "awaiting_payment";
    const paymentStatus: Order["payment"]["status"] =
      input.payment === "account" ? "on_account" : online ? "paid" : "pending";

    const order = await mutateStore((data) => {
      const id = `AN-${data.nextOrder}`;
      data.nextOrder += 1;
      const timeline: Order["timeline"] = [{ at: now, label: "Order placed", note: input.poNumber ? `PO ${input.poNumber}` : undefined }];
      if (online) timeline.push({ at: now, label: "Payment received", note: quote.testMode ? "Test payment: no money was taken" : undefined });
      if (input.payment === "bank_transfer") timeline.push({ at: now, label: "Waiting for bank transfer", note: `Reference ${id}` });
      if (input.payment === "account") timeline.push({ at: now, label: "Charged to your account", note: "Invoice due in 30 days" });

      const created: Order = {
        id,
        createdAt: now,
        customer: {
          // The account holder when signed in (the delivery name may be a
          // department or a goods-in desk); a guest's own name otherwise
          name: customer?.name ?? billing.name,
          email,
          company: customer?.company ?? input.shipping.company,
          userId: customer?.id,
          type: customer?.type === "trade" && customer.status === "active" ? "trade" : "retail",
        },
        lines: lines.map((l) => ({ ...l, sku: skuFor(data, l.slug) })),
        subtotal: quote.subtotal,
        discount: quote.discount,
        shipping: quote.shipping,
        vat: quote.vat,
        total: quote.total,
        coupon: quote.coupon?.code,
        zone: quote.zone,
        shippingMethod: `${rate.label}, ${rate.eta.charAt(0).toLowerCase()}${rate.eta.slice(1)}`,
        payment: {
          method: input.payment,
          status: paymentStatus,
          reference: online && quote.testMode ? `TEST-${id}` : input.payment === "bank_transfer" ? id : undefined,
        },
        status,
        shippingAddress: input.shipping,
        billingAddress: billing,
        poNumber: input.poNumber,
        notes: input.notes,
        timeline,
      };
      data.orders.unshift(created);

      // Sold units come off stock (never below zero); the admin shows the rest
      for (const l of lines) {
        if (l.slug in data.stock) data.stock[l.slug] = Math.max(0, data.stock[l.slug] - l.quantity);
      }

      if (quote.coupon) {
        const coupon = data.coupons.find((c) => c.code === quote.coupon!.code);
        if (coupon) coupon.used += 1;
      }
      // A signed-in customer's first delivery address is kept for next time
      const record = customer && data.customers.find((c) => c.id === customer.id);
      if (record && record.addresses.length === 0) record.addresses.push(input.shipping);

      logActivity(data, customer?.company ?? input.shipping.name, `placed order ${id} (${input.payment.replace("_", " ")})`);
      return created;
    });

    session.basket = [];
    session.orders = [order.id, ...(session.orders ?? [])].slice(0, 20);

    if (process.env.NODE_ENV !== "production") {
      // Email isn't connected yet: the confirmation would go to this address
      console.info(`[checkout] order ${order.id} placed; confirmation email to ${email} (not sent: email not connected)`);
    }

    return json(
      { ...(await toSessionState(session)), orderId: order.id, redirect: `/checkout/confirmation/${order.id}` },
      { status: 201 },
    );
  });
}

// The catalogue SKU for the invoice and the order lines
const skuFor = (data: StoreData, slug: string) => productIn(data, slug)?.sku ?? "";
