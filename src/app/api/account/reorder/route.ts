import type { NextRequest } from "next/server";
import { z } from "zod";
import { customerFor } from "@/lib/server/auth";
import { orderFor } from "@/lib/server/portal";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { addToBasket, toSessionState } from "@/lib/server/shop";

const schema = z.object({ orderId: z.string().regex(/^AN-\d{4,7}$/) }).strict();

// POST /api/account/reorder { orderId }: puts a past order's lines back in
// the basket at today's prices, with the options chosen at the time. Lines
// whose options are no longer offered (or that are no longer sold) are listed
// so the customer can add them by hand.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "reorder", { limit: 20, windowMs: 60_000 });
    const { orderId } = await readJson(req, schema);
    const customer = await customerFor(session.customerId);
    const order = await orderFor(customer, orderId);
    if (!order) throw new ApiError(404, "not_found", "We couldn't find that order.");

    const added: string[] = [];
    const skipped: { name: string; slug: string; reason: string }[] = [];
    for (const line of order.lines) {
      try {
        await addToBasket(session, line.slug, line.quantity, line.selection ?? {});
        added.push(line.name);
      } catch (error) {
        const reason =
          error instanceof ApiError && error.code === "invalid_selection"
            ? "Choose the options again on the product page"
            : error instanceof ApiError
              ? error.message
              : "Couldn't be added";
        skipped.push({ name: line.name, slug: line.slug, reason });
      }
    }
    return json({ ...(await toSessionState(session)), added, skipped });
  });
}
