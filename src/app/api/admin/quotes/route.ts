import type { NextRequest } from "next/server";
import { newQuoteSchema } from "@/lib/forms/admin-schemas";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";
import type { Quote } from "@/lib/store/types";

// POST /api/admin/quotes { customerId?, name, email, company? }
// Staff start a quotation themselves (a phone or email request) and price it
// on the next screen.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "quotes", "quotes-new", 30);
    const input = await readJson(req, newQuoteSchema);
    const now = new Date().toISOString();
    const quote = await mutateStore((data) => {
      const account = input.customerId ? data.customers.find((c) => c.id === input.customerId) : undefined;
      if (input.customerId && !account) throw new ApiError(422, "unknown_customer", "Pick a customer from the list.");
      const q: Quote = {
        id: `Q-${data.nextQuote}`,
        createdAt: now,
        status: "in_review",
        source: "admin",
        customer: account
          ? { name: account.name, email: account.email, company: account.company, userId: account.id }
          : { name: input.name, email: input.email, company: input.company || undefined },
        items: [],
        owner: staff.id,
        lines: [],
        delivery: 0,
        history: [{ at: now, label: `Started by ${staff.name}` }],
      };
      data.nextQuote += 1;
      data.quotes.unshift(q);
      logActivity(data, staff.name, `started quotation ${q.id}`);
      return q;
    });
    return json({ quote, redirect: `/admin/quotations/${quote.id}` }, { status: 201 });
  });
}
