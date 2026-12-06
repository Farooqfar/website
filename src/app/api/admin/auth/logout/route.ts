import type { NextRequest } from "next/server";
import { guardWrite, handle, json } from "@/lib/server/security";
import { rotateSession } from "@/lib/server/session";

// POST /api/admin/auth/logout: ends the staff sign-in and starts a new
// session id. A customer signed in on the same browser stays signed in.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "admin-logout");
    const next = await rotateSession(session);
    delete next.staffId;
    return json({ redirect: "/admin/login" });
  });
}
