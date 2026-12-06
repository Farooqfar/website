import type { NextRequest } from "next/server";
import { getProduct, getReviews } from "@/lib/catalog/service";
import { reviewQuerySchema, slugSchema } from "@/lib/catalog/query";
import { ApiError, guardWrite, handle, json, rateLimit, readJson } from "@/lib/server/security";
import { reviewSchema } from "@/lib/session/types";

async function productSlug(ctx: RouteContext<"/api/products/[slug]/reviews">) {
  const slug = slugSchema.safeParse((await ctx.params).slug);
  if (!slug.success || !(await getProduct(slug.data))) {
    throw new ApiError(404, "not_found", "We couldn't find that product.");
  }
  return slug.data;
}

// GET /api/products/:slug/reviews?filter=all|trade|retail|photos&sort=recent|highest|lowest&offset=&limit=
export async function GET(req: NextRequest, ctx: RouteContext<"/api/products/[slug]/reviews">) {
  return handle(async () => {
    rateLimit(req, "catalog", 300, 60_000);
    const slug = await productSlug(ctx);
    const query = reviewQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
    return json(await getReviews(slug, query), { cache: "catalog" });
  });
}

// POST /api/products/:slug/reviews
// Takes a review for moderation. Nothing is published until A&N checks it
// against an order, so the response never echoes it into the list.
export async function POST(req: NextRequest, ctx: RouteContext<"/api/products/[slug]/reviews">) {
  return handle(async () => {
    const session = await guardWrite(req, "review", { limit: 3, windowMs: 10 * 60_000 });
    const slug = await productSlug(ctx);
    const input = await readJson(req, reviewSchema);
    if (input.website) return json({ ok: true }, { status: 202 }); // honeypot: pretend it worked
    // Placeholder until the backend stores reviews (weeks 3–9)
    console.info("[reviews] received for moderation", { slug, session: session.id.slice(0, 8), rating: input.rating });
    return json({ ok: true, message: "Thanks. We'll publish your review once we've matched it to your order." }, { status: 202 });
  });
}
