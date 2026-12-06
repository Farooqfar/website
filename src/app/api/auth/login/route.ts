import type { NextRequest } from "next/server";
import { loginSchema } from "@/lib/forms/schemas";
import { findCustomerByEmail, homeFor, signIn } from "@/lib/server/accounts";
import { verifyOrWaste } from "@/lib/server/password";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { toSessionState } from "@/lib/server/shop";

// POST /api/auth/login { email, password, portal }
// The same answer for a wrong email and a wrong password, and the same time
// taken, so the form can't be used to find out who has an account.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "login", { limit: 10, windowMs: 10 * 60_000 });
    const input = await readJson(req, loginSchema);
    const customer = await findCustomerByEmail(input.email);
    const ok = await verifyOrWaste(input.password, customer?.passwordHash || undefined);
    if (!customer || !ok) {
      throw new ApiError(401, "invalid_login", "That email and password don't match an account. Check them and try again.");
    }
    if (customer.status === "rejected" || customer.status === "suspended") {
      throw new ApiError(403, "account_closed", "This account can't sign in. Contact our team and we'll help.");
    }
    if (input.portal === "trade" && customer.type !== "trade") {
      throw new ApiError(
        403,
        "not_trade",
        "This is a customer account, not a trade account. Use the customer login, or apply for a trade account.",
      );
    }
    const next = await signIn(session, customer.id);
    return json({ ...(await toSessionState(next)), redirect: homeFor(customer) });
  });
}
