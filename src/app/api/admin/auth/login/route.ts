import type { NextRequest } from "next/server";
import { adminLoginSchema } from "@/lib/forms/admin-schemas";
import { safeNext } from "@/lib/server/accounts";
import { ensureOwner, isOwnerLogin } from "@/lib/server/owner";
import { verifyOrWaste } from "@/lib/server/password";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { rotateSession } from "@/lib/server/session";
import { logActivity, mutateStore, readStore } from "@/lib/server/store";

// POST /api/admin/auth/login { email, password, next? }
// Staff sign in separately from customers. A wrong email and a wrong
// password get the same answer and take the same time.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "admin-login", { limit: 8, windowMs: 10 * 60_000 });
    const input = await readJson(req, adminLoginSchema);
    const needle = input.email.toLowerCase();
    let staff = (await readStore()).staff.find((s) => s.email.toLowerCase() === needle && s.status !== "invited");
    let ok = await verifyOrWaste(input.password, staff?.passwordHash || undefined);
    // The owner's sign-in from ADMIN_EMAIL and ADMIN_PASSWORD (see owner.ts)
    if (!ok && isOwnerLogin(input.email, input.password)) {
      staff = await mutateStore(ensureOwner);
      ok = true;
    }
    if (!staff || !ok) {
      throw new ApiError(401, "invalid_login", "That email and password don't match a staff account.");
    }
    const next = await rotateSession(session);
    next.staffId = staff.id;
    await mutateStore((data) => {
      const record = data.staff.find((s) => s.id === staff.id);
      if (record) record.lastActiveAt = new Date().toISOString();
      logActivity(data, staff.name, "signed in to the admin");
    });
    return json({ redirect: safeNext(req.nextUrl.searchParams.get("next"), "/admin") });
  });
}
