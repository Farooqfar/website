import type { NextRequest } from "next/server";
import { roundMoney } from "@/lib/catalog/pricing";
import { formatPrice } from "@/lib/format";
import { orderActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";
import type { Order } from "@/lib/store/types";

const DONE: Order["status"][] = ["cancelled", "refunded"];

// PATCH /api/admin/orders/:id { action, ... }
// Staff move an order on: packing, shipped with tracking, delivered,
// refunds, cancellations, payments received and internal notes. Customers
// see the new status and tracking in their account and on Track order.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/orders/[id]">) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "orders", "orders");
    const { id } = await ctx.params;
    const input = await readJson(req, orderActionSchema);
    const now = new Date().toISOString();

    const order = await mutateStore((data) => {
      const o = data.orders.find((x) => x.id === id);
      if (!o) throw new ApiError(404, "not_found", "We couldn't find that order.");
      const closed = DONE.includes(o.status);

      switch (input.action) {
        case "status": {
          if (closed) throw new ApiError(409, "closed", "This order is closed and can't change status.");
          o.status = input.status;
          const label = { paid: "Marked as paid", processing: "Picking started", delivered: "Delivered" }[input.status];
          o.timeline.push({ at: now, label, note: `By ${staff.name}` });
          logActivity(data, staff.name, `${input.status === "processing" ? "started picking" : `marked ${input.status}`} ${o.id}`);
          break;
        }
        case "ship": {
          if (closed) throw new ApiError(409, "closed", "A cancelled or refunded order can't be shipped.");
          o.status = "shipped";
          o.tracking = { carrier: input.carrier, number: input.number };
          o.timeline.push({ at: now, label: "Dispatched", note: `${input.carrier} ${input.number}` });
          logActivity(data, staff.name, `shipped ${o.id} with ${input.carrier}`);
          break;
        }
        case "refund": {
          if (o.status === "refunded") throw new ApiError(409, "closed", "This order is already refunded in full.");
          const left = roundMoney(o.total - (o.refunded ?? 0));
          if (input.amount > left) {
            throw new ApiError(422, "too_much", `You can refund up to ${formatPrice(left)}.`, { amount: [`Up to ${formatPrice(left)}`] });
          }
          o.refunded = roundMoney((o.refunded ?? 0) + input.amount);
          const full = o.refunded >= o.total;
          if (full) {
            o.status = "refunded";
            o.payment.status = "refunded";
          }
          o.timeline.push({ at: now, label: full ? "Refunded" : `Part refund of ${formatPrice(input.amount)}`, note: input.reason });
          logActivity(data, staff.name, `refunded ${formatPrice(input.amount)} on ${o.id}`);
          break;
        }
        case "cancel": {
          if (closed) throw new ApiError(409, "closed", "This order is already closed.");
          if (o.status === "shipped" || o.status === "delivered") {
            throw new ApiError(409, "shipped", "This order has shipped. Refund it instead.");
          }
          o.status = "cancelled";
          if (o.payment.status === "on_account" || o.payment.status === "pending") o.payment.status = "refunded";
          if (input.restock) {
            for (const l of o.lines) if (l.slug in data.stock) data.stock[l.slug] += l.quantity;
          }
          o.timeline.push({ at: now, label: "Cancelled", note: input.reason });
          logActivity(data, staff.name, `cancelled ${o.id}`);
          break;
        }
        case "mark_paid": {
          if (o.payment.status !== "pending" && o.payment.status !== "on_account") {
            throw new ApiError(409, "paid", "This order is already paid.");
          }
          const onAccount = o.payment.status === "on_account";
          o.payment.status = "paid";
          if (o.status === "awaiting_payment") o.status = "paid";
          o.timeline.push({ at: now, label: onAccount ? "Invoice paid" : "Payment received", note: `Recorded by ${staff.name}` });
          logActivity(data, staff.name, `recorded payment for ${o.id}`);
          break;
        }
        case "note": {
          (o.internalNotes ??= []).unshift({ at: now, by: staff.name, text: input.text });
          logActivity(data, staff.name, `added a note to ${o.id}`);
          break;
        }
      }
      return o;
    });

    return json({ order });
  });
}
