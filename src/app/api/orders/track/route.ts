import type { NextRequest } from "next/server";
import { trackSchema } from "@/lib/forms/schemas";
import { countryName } from "@/lib/geo/countries";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { readStore } from "@/lib/server/store";
import { orderStatusLabels } from "@/lib/store/types";

// POST /api/orders/track { order, email }: the status of one order, for
// anyone who has both its number and the email it was placed with. A wrong
// number and a wrong email get the same answer, and the rate limit is tight,
// so it can't be used to find out which orders exist. Only what a parcel
// tracker shows comes back: no names, addresses or prices.
export async function POST(req: NextRequest) {
  return handle(async () => {
    await guardWrite(req, "track-order", { limit: 10, windowMs: 10 * 60_000 });
    const { order: id, email } = await readJson(req, trackSchema);
    const order = (await readStore()).orders.find((o) => o.id === id && o.customer.email.toLowerCase() === email);
    if (!order) {
      throw new ApiError(404, "not_found", "We couldn't find an order with that number and email. Check both and try again.");
    }
    return json({
      id: order.id,
      createdAt: order.createdAt,
      status: order.status,
      statusLabel: orderStatusLabels[order.status],
      items: order.lines.length,
      shippingMethod: order.shippingMethod,
      destination: `${order.shippingAddress.city}, ${countryName(order.shippingAddress.country)}`,
      tracking: order.tracking ?? null,
      timeline: order.timeline,
      signedInOrder: !!order.customer.userId,
    });
  });
}
