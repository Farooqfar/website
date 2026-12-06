import type { NextRequest } from "next/server";
import { getProductBySku } from "@/lib/catalog/service";
import { priceTiers, unitPriceFor } from "@/lib/catalog/pricing";
import { tradeCustomerFor } from "@/lib/server/auth";
import { readSession } from "@/lib/server/session";
import { handle, json, rateLimit } from "@/lib/server/security";
import { listDiscount } from "@/lib/server/store";

// GET /api/trade/lookup?skus=A,B: quick-order rows check their SKU as you
// type. Returns the product, its minimum and the trade price at that
// minimum. Approved trade accounts only.
export async function GET(req: NextRequest) {
  return handle(async () => {
    rateLimit(req, "sku-lookup", 120, 60_000);
    const session = await readSession();
    const customer = await tradeCustomerFor(session?.customerId);
    const discount = await listDiscount(customer.priceList);
    const skus = (req.nextUrl.searchParams.get("skus") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 50);
    const items = await Promise.all(skus.map(async (sku) => {
      const p = await getProductBySku(sku);
      if (!p) return { sku, found: false as const };
      const tiers = priceTiers(p.tiers, discount);
      return {
        sku,
        found: true as const,
        slug: p.slug,
        name: p.name,
        image: p.image,
        unit: p.unit,
        minOrder: p.minOrder,
        needsOptions: p.options !== null || p.choices !== null,
        tiers,
        price: unitPriceFor(tiers, p.minOrder),
      };
    }));
    return json({ items });
  });
}
