import type { NextRequest } from "next/server";
import { listProducts } from "@/lib/catalog/service";
import { parseProductListQuery } from "@/lib/catalog/query";
import { handle, json, rateLimit } from "@/lib/server/security";

// GET /api/products?category=&collection=&q=&view=&sort=&page=&min=&max=
// One page of products. Bad values fall back to defaults instead of failing.
export async function GET(req: NextRequest) {
  return handle(async () => {
    rateLimit(req, "catalog", 300, 60_000);
    const query = parseProductListQuery(req.nextUrl.searchParams);
    return json(await listProducts(query), { cache: "catalog" });
  });
}
