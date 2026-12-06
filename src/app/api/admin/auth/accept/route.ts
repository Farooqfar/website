import type { NextRequest } from "next/server";
import { acceptInviteSchema } from "@/lib/forms/admin-schemas";
import { hashPassword, hashToken } from "@/lib/server/password";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { rotateSession } from "@/lib/server/session";
import { logActivity, mutateStore, readStore } from "@/lib/server/store";

// POST /api/admin/auth/accept { token, password }
// An invited staff member opens their invite link and sets a password.
// The link works once and for 7 days.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "admin-accept", { limit: 10, windowMs: 10 * 60_000 });
    const input = await readJson(req, acceptInviteSchema);
    const hash = hashToken(input.token);
    const invited = (await readStore()).staff.find((s) => s.inviteToken?.hash === hash && s.inviteToken.expiresAt > Date.now());
    if (!invited) {
      throw new ApiError(410, "invite_expired", "This invite link has expired or was already used. Ask a super admin to send a new one.");
    }
    const passwordHash = await hashPassword(input.password);
    await mutateStore((data) => {
      const record = data.staff.find((s) => s.id === invited.id);
      if (!record) throw new ApiError(410, "invite_expired", "This invite is no longer valid.");
      record.passwordHash = passwordHash;
      record.status = "active";
      record.lastActiveAt = new Date().toISOString();
      delete record.inviteToken;
      logActivity(data, record.name, "accepted their invite and set a password");
    });
    const next = await rotateSession(session);
    next.staffId = invited.id;
    return json({ redirect: "/admin" });
  });
}
