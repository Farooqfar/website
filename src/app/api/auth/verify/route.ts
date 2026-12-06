import { NextResponse, type NextRequest } from "next/server";
import { findCustomerByVerifyToken } from "@/lib/server/accounts";
import { mutateStore } from "@/lib/server/store";

// GET /api/auth/verify?token=…: the link from the welcome email. Marks the
// email as verified and opens the account with a confirmation.
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const customer = token.length >= 10 && token.length <= 100 ? await findCustomerByVerifyToken(token) : undefined;
  if (!customer) return NextResponse.redirect(new URL("/account/login?verify=expired", req.url), 303);
  await mutateStore((data) => {
    const record = data.customers.find((c) => c.id === customer.id);
    if (!record) return;
    record.emailVerified = true;
    delete record.verifyToken;
  });
  const home = customer.type === "trade" ? "/trade/login?verified=1" : "/account/login?verified=1";
  return NextResponse.redirect(new URL(home, req.url), 303);
}
