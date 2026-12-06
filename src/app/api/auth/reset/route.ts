import type { NextRequest } from "next/server";
import { resetSchema } from "@/lib/forms/schemas";
import { findCustomerByResetToken } from "@/lib/server/accounts";
import { hashPassword } from "@/lib/server/password";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

// POST /api/auth/reset { token, password }: sets the new password and uses
// up the link. The customer then signs in with it.
export async function POST(req: NextRequest) {
  return handle(async () => {
    await guardWrite(req, "reset", { limit: 10, windowMs: 15 * 60_000 });
    const input = await readJson(req, resetSchema);
    const customer = await findCustomerByResetToken(input.token);
    if (!customer) {
      throw new ApiError(400, "link_expired", "This link has expired or was already used. Ask for a new one.");
    }
    const passwordHash = await hashPassword(input.password);
    await mutateStore((data) => {
      const record = data.customers.find((c) => c.id === customer.id);
      if (!record) return;
      record.passwordHash = passwordHash;
      delete record.resetToken;
      logActivity(data, record.name, "reset their password");
    });
    return json({ ok: true, portal: customer.type === "trade" ? "trade" : "retail" });
  });
}
