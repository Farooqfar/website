import type { NextRequest } from "next/server";
import { totalsSchema } from "@/lib/forms/schemas";
import { priceCheckout } from "@/lib/server/checkout";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";

// POST /api/checkout/totals { country, rateId?, coupon?, email? }: what the
// order would cost delivered to that country, with the delivery rates, the
// discount code's result and the payment methods that can be used. Nothing
// is saved. POST (not GET) so the discount code stays out of URLs and logs.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "checkout-totals", { limit: 120, windowMs: 60_000 });
    const input = await readJson(req, totalsSchema);
    const { quote } = await priceCheckout(session, input);
    return json(quote);
  });
}
