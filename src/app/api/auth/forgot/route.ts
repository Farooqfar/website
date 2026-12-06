import type { NextRequest } from "next/server";
import { forgotSchema } from "@/lib/forms/schemas";
import { RESET_TTL_MS, findCustomerByEmail, oneTimeLink } from "@/lib/server/accounts";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { mutateStore } from "@/lib/server/store";

// POST /api/auth/forgot { email }: always the same answer, whether or not
// the email has an account. The link works once, for an hour.
export async function POST(req: NextRequest) {
  return handle(async () => {
    await guardWrite(req, "forgot", { limit: 5, windowMs: 15 * 60_000 });
    const input = await readJson(req, forgotSchema);
    const customer = await findCustomerByEmail(input.email);
    let devLink: string | undefined;
    if (customer && customer.status !== "rejected" && customer.status !== "suspended") {
      const path = input.portal === "trade" ? "/account/reset-password?portal=trade" : "/account/reset-password";
      const link = oneTimeLink(req, path, "Password reset");
      devLink = link.devLink;
      await mutateStore((data) => {
        const record = data.customers.find((c) => c.id === customer.id);
        if (record) record.resetToken = { hash: link.hash, expiresAt: Date.now() + RESET_TTL_MS };
      });
    }
    return json({ ok: true, devLink });
  });
}
