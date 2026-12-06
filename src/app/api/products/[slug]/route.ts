import type { NextRequest } from "next/server";
import { getProduct } from "@/lib/catalog/service";
import { slugSchema } from "@/lib/catalog/query";
import { ApiError, handle, json, rateLimit } from "@/lib/server/security";

// GET /api/products/:slug: the full product
export async function GET(req: NextRequest, ctx: RouteContext<"/api/products/[slug]">) {
  return handle(async () => {
    rateLimit(req, "catalog", 300, 60_000);
    const slug = slugSchema.safeParse((await ctx.params).slug);
    const product = slug.success ? await getProduct(slug.data) : null;
    if (!product) throw new ApiError(404, "not_found", "We couldn't find that product.");
    return json(product, { cache: "catalog" });
  });
}
