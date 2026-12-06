import type { NextRequest } from "next/server";
import { z } from "zod";
import { getCategory } from "@/lib/catalog/service";
import { COLLECTION_SORTS, slugSchema } from "@/lib/catalog/query";
import { ApiError, handle, json, rateLimit } from "@/lib/server/security";

// GET /api/categories/:category?sort=popularity|name
// The category and its collections (the cards on the category page)
export async function GET(req: NextRequest, ctx: RouteContext<"/api/categories/[category]">) {
  return handle(async () => {
    rateLimit(req, "catalog", 300, 60_000);
    const slug = slugSchema.safeParse((await ctx.params).category);
    if (!slug.success) throw new ApiError(404, "not_found", "We couldn't find that category.");
    const sort = z.enum(COLLECTION_SORTS).catch("popularity").parse(req.nextUrl.searchParams.get("sort"));
    const result = await getCategory(slug.data, sort);
    if (!result) throw new ApiError(404, "not_found", "We couldn't find that category.");
    return json(result, { cache: "catalog" });
  });
}
