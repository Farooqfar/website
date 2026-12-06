import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { assertQuantity, requireProduct, validateSelection } from "@/lib/server/shop";
import { quoteSchema } from "@/lib/session/types";

// POST /api/quotes { slug, quantity, selection, name, email, company?, message? }
// Strict limit: 5 requests per 10 minutes per address.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "quote", { limit: 5, windowMs: 10 * 60_000 });
    const input = await readJson(req, quoteSchema);
    const reference = `Q-${randomBytes(3).toString("hex").toUpperCase()}`;
    if (input.website) return json({ reference }, { status: 201 }); // honeypot

    const product = await requireProduct(input.slug);
    assertQuantity(product, input.quantity);
    // Quotes may be sent before every option is chosen
    const selection = (() => {
      try {
        return validateSelection(product, input.selection).selection;
      } catch {
        return {};
      }
    })();

    session.quotes = [...session.quotes, { reference, slug: product.slug, createdAt: Date.now() }].slice(-20);
    // Placeholder until the backend emails the sales team (weeks 3–9).
    // Personal details are not logged.
    console.info("[quotes] received", { reference, slug: product.slug, quantity: input.quantity, options: Object.keys(selection).length });
    return json({ reference }, { status: 201 });
  });
}
