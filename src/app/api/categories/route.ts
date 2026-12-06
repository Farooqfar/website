import { getCategories } from "@/lib/catalog/service";
import { handle, json } from "@/lib/server/security";

// GET /api/categories: every top-level category
export async function GET() {
  return handle(async () => json(await getCategories(), { cache: "catalog" }));
}
