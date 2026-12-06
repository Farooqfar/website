import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { enquirySchema } from "@/lib/forms/schemas";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { mutateStore } from "@/lib/server/store";
import type { Quote } from "@/lib/store/types";

// POST /api/enquiries: contact, trade, made-to-order and logo development
// forms. Topics that ask for a price also open a quotation in the admin.
const quoteTopics = new Set(["quote", "made-to-order", "logo-development", "trade"]);

export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "enquiry", { limit: 6, windowMs: 10 * 60_000 });
    const input = await readJson(req, enquirySchema);
    const reference = await mutateStore((data) => {
      const id = `ENQ-${Date.now().toString(36).toUpperCase()}`;
      data.enquiries.unshift({
        id,
        createdAt: new Date().toISOString(),
        topic: input.topic,
        name: input.name,
        email: input.email,
        company: input.company,
        phone: input.phone,
        product: input.product,
        message: input.message,
        details: input.details,
        status: "new",
      });
      if (quoteTopics.has(input.topic)) {
        const quote: Quote = {
          id: `Q-${data.nextQuote++}`,
          createdAt: new Date().toISOString(),
          status: "new",
          source: input.topic === "quote" ? "contact" : (input.topic as Quote["source"]),
          customer: { name: input.name, email: input.email, company: input.company, userId: session.customerId },
          items: [
            {
              name: input.product || input.details?.product || "See message",
              quantity: Number(input.details?.quantity) || 1,
              notes: Object.entries(input.details ?? {})
                .map(([k, v]) => `${k}: ${v}`)
                .join(", ") || undefined,
            },
          ],
          message: input.message,
        };
        data.quotes.unshift(quote);
        return quote.id;
      }
      return id;
    });
    return json({ reference, id: randomUUID() }, { status: 201 });
  });
}
