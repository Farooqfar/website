import type { NextRequest } from "next/server";
import { getProductBySku } from "@/lib/catalog/service";
import { quickOrderSchema } from "@/lib/forms/schemas";
import { tradeCustomerFor } from "@/lib/server/auth";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { addToBasket, toSessionState } from "@/lib/server/shop";

// POST /api/trade/quick-order { lines: [{ sku, quantity }] }: adds every
// line it can to the basket and says why the others couldn't go in.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "quick-order", { limit: 30, windowMs: 60_000 });
    await tradeCustomerFor(session.customerId);
    const { lines } = await readJson(req, quickOrderSchema);

    const added: { sku: string; name: string; quantity: number }[] = [];
    const problems: { sku: string; message: string }[] = [];
    for (const line of lines) {
      const product = await getProductBySku(line.sku);
      if (!product) {
        problems.push({ sku: line.sku, message: "We don't recognise this SKU" });
        continue;
      }
      if (product.options || product.choices) {
        problems.push({ sku: line.sku, message: "Choose its options on the product page" });
        continue;
      }
      try {
        await addToBasket(session, product.slug, line.quantity, {});
        added.push({ sku: product.sku, name: product.name, quantity: line.quantity });
      } catch (error) {
        problems.push({ sku: line.sku, message: error instanceof ApiError ? error.message : "Couldn't be added" });
      }
    }
    return json({ ...(await toSessionState(session)), added, problems });
  });
}
