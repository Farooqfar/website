import type { NextRequest } from "next/server";
import { registerSchema } from "@/lib/forms/schemas";
import { findCustomerByEmail, homeFor, newCustomerId, oneTimeLink, signIn } from "@/lib/server/accounts";
import { hashPassword } from "@/lib/server/password";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { toSessionState } from "@/lib/server/shop";
import { logActivity, mutateStore } from "@/lib/server/store";

// POST /api/auth/register: customer and trade accounts. Customer accounts
// can shop straight away; trade applications wait for approval in the admin
// (Customers → Approvals) and shop at retail prices until then.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "register", { limit: 5, windowMs: 60 * 60_000 });
    const input = await readJson(req, registerSchema);
    if (await findCustomerByEmail(input.email)) {
      throw new ApiError(409, "email_taken", "Check the form.", {
        email: ["There's already an account with this email. Sign in, or reset your password."],
      });
    }
    const passwordHash = await hashPassword(input.password);
    const verify = oneTimeLink(req, "/api/auth/verify", "Email verification");
    const trade = input.accountType === "trade";

    const customer = await mutateStore((data) => {
      const record = {
        id: newCustomerId(),
        email: input.email,
        name: input.name,
        company: input.company,
        vatNumber: input.vatNumber || undefined,
        phone: input.phone,
        businessType: input.businessType,
        type: input.accountType,
        status: trade ? ("pending" as const) : ("active" as const),
        priceList: "retail" as const,
        terms: "card" as const,
        creditLimit: 0,
        createdAt: new Date().toISOString(),
        emailVerified: false,
        addresses: [],
        marketing: input.marketing ?? false,
        passwordHash,
        verifyToken: verify.hash,
      };
      data.customers.unshift(record);
      logActivity(
        data,
        input.name,
        trade ? `applied for a trade account for ${input.company}` : "created a customer account",
      );
      return record;
    });

    const next = await signIn(session, customer.id);
    return json(
      { ...(await toSessionState(next)), redirect: homeFor(customer), devLink: verify.devLink },
      { status: 201 },
    );
  });
}
