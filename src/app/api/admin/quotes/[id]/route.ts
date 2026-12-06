import type { NextRequest } from "next/server";
import { productIn } from "@/lib/catalog/source";
import { roundMoney } from "@/lib/catalog/pricing";
import { quoteActionSchema } from "@/lib/forms/admin-schemas";
import { zoneFor } from "@/lib/geo/countries";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";
import type { Order, OrderLine, Quote } from "@/lib/store/types";

const total = (q: Pick<Quote, "lines" | "delivery">) =>
  roundMoney((q.lines ?? []).reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) + (q.delivery ?? 0));

// PATCH /api/admin/quotes/:id { action, ... }
// Price a quotation line by line, send it, record the customer's answer and
// turn an accepted quote into an order at the quoted prices.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/quotes/[id]">) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "quotes", "quotes");
    const { id } = await ctx.params;
    const input = await readJson(req, quoteActionSchema, 64 * 1024);
    const now = new Date().toISOString();

    const result = await mutateStore((data) => {
      const q = data.quotes.find((x) => x.id === id);
      if (!q) throw new ApiError(404, "not_found", "We couldn't find that quotation.");
      const log = (label: string) => (q.history ??= []).push({ at: now, label });
      if (q.orderId && input.action !== "reopen") throw new ApiError(409, "converted", `This quotation is already order ${q.orderId}.`);

      switch (input.action) {
        case "save":
        case "send": {
          if (q.status === "accepted" || q.status === "declined") {
            throw new ApiError(409, "answered", "The customer has answered this quotation. Reopen it to change the prices.");
          }
          if (input.owner && !data.staff.some((s) => s.id === input.owner)) {
            throw new ApiError(422, "invalid_owner", "Pick a member of staff.", { owner: ["Pick a member of staff"] });
          }
          if (input.owner && input.owner !== q.owner) log(`Assigned to ${data.staff.find((s) => s.id === input.owner)?.name}`);
          q.lines = input.lines;
          q.delivery = input.delivery;
          q.validUntil = input.validUntil || undefined;
          q.dispatch = input.dispatch;
          q.paymentTerms = input.paymentTerms;
          q.reply = input.reply;
          q.owner = input.owner || undefined;
          q.value = total(q);
          if (input.action === "send") {
            if (!q.lines.length) throw new ApiError(422, "no_lines", "Add at least one priced line before sending.");
            if (!q.validUntil) throw new ApiError(422, "no_date", "Set how long the prices hold.", { validUntil: ["Pick a date"] });
            q.status = "sent";
            q.sentAt = now;
            log(`Quotation sent by ${staff.name}`);
            logActivity(data, staff.name, `sent quotation ${q.id} to ${q.customer.company ?? q.customer.name}`);
          } else {
            if (q.status === "new") q.status = "in_review";
            log(`Draft saved by ${staff.name}`);
            logActivity(data, staff.name, `saved a draft of ${q.id}`);
          }
          break;
        }
        case "accept":
        case "decline": {
          if (q.status !== "sent") throw new ApiError(409, "not_sent", "Only a sent quotation can be accepted or declined.");
          q.status = input.action === "accept" ? "accepted" : "declined";
          log(input.action === "accept" ? `Accepted, recorded by ${staff.name}` : `Declined, recorded by ${staff.name}`);
          logActivity(data, staff.name, `marked ${q.id} as ${q.status}`);
          break;
        }
        case "reopen": {
          if (q.orderId) throw new ApiError(409, "converted", `This quotation is already order ${q.orderId}.`);
          q.status = "in_review";
          log(`Reopened by ${staff.name}`);
          break;
        }
        case "convert": {
          if (q.status !== "accepted") throw new ApiError(409, "not_accepted", "Convert a quotation once the customer accepts it.");
          const customer = q.customer.userId ? data.customers.find((c) => c.id === q.customer.userId) : undefined;
          const address = customer?.addresses[0];
          if (!customer || !address) {
            throw new ApiError(422, "no_account", "This customer has no account with a delivery address. Add them under Customers first.");
          }
          const lines: OrderLine[] = (q.lines ?? []).map((l) => {
            const p = l.slug ? productIn(data, l.slug) : undefined;
            if (!p) throw new ApiError(422, "unknown_line", `"${l.name}" isn't linked to a catalogue product.`);
            return {
              slug: p.slug,
              name: p.name,
              sku: p.sku,
              image: p.image,
              unit: p.unit,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
              lineTotal: roundMoney(l.unitPrice * l.quantity),
              details: [l.detail, `Quoted on ${q.id}`].filter((d): d is string => !!d),
            };
          });
          if (!lines.length) throw new ApiError(422, "no_lines", "This quotation has no priced lines.");
          const zone = zoneFor(address.country);
          const subtotal = roundMoney(lines.reduce((s, l) => s + l.lineTotal, 0));
          const shipping = q.delivery ?? 0;
          const vat = zone === "uk" ? roundMoney((subtotal + shipping) * data.settings.vatRate) : 0;
          const onAccount = customer.type === "trade" && customer.status === "active" && customer.terms === "30-days";
          const orderId = `AN-${data.nextOrder}`;
          data.nextOrder += 1;
          const order: Order = {
            id: orderId,
            createdAt: now,
            customer: { name: customer.name, email: customer.email, company: customer.company, userId: customer.id, type: customer.type },
            lines,
            subtotal,
            discount: 0,
            shipping,
            vat,
            total: roundMoney(subtotal + shipping + vat),
            zone,
            shippingMethod: q.dispatch ? `Quoted delivery, dispatch ${q.dispatch.charAt(0).toLowerCase()}${q.dispatch.slice(1)}` : "Quoted delivery",
            payment: { method: onAccount ? "account" : "bank_transfer", status: onAccount ? "on_account" : "pending", reference: onAccount ? undefined : orderId },
            status: onAccount ? "on_account" : "awaiting_payment",
            shippingAddress: address,
            billingAddress: address,
            timeline: [
              { at: now, label: "Order placed", note: `From quotation ${q.id}` },
              onAccount ? { at: now, label: "Charged to your account", note: "Invoice due in 30 days" } : { at: now, label: "Waiting for bank transfer", note: `Reference ${orderId}` },
            ],
          };
          data.orders.unshift(order);
          q.orderId = orderId;
          log(`Converted to order ${orderId} by ${staff.name}`);
          logActivity(data, staff.name, `converted ${q.id} into order ${orderId}`);
          break;
        }
      }
      return q;
    });

    return json({ quote: result });
  });
}
