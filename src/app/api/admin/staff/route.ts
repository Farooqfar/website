import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { staffRoleLabels } from "@/lib/store/types";
import { staffActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite } from "@/lib/server/admin";
import { newToken } from "@/lib/server/password";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore, type StoreData } from "@/lib/server/store";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Email isn't connected yet: the invite link goes to the server log, and in
// development back to the page so the flow can be tried
function inviteLink(req: NextRequest, token: string) {
  const url = `${req.nextUrl.origin}/admin/welcome?token=${token}`;
  if (process.env.NODE_ENV === "production") {
    console.warn("[admin] invite created, but email isn't connected yet");
    return undefined;
  }
  console.info(`[admin] invite link: ${url}`);
  return url;
}

const superAdmins = (data: StoreData) => data.staff.filter((s) => s.role === "super_admin" && s.status !== "invited");

// POST /api/admin/staff { action, ... }: invite staff, change roles, resend
// invites and remove access. Super admins only. The last super admin can't
// be demoted or removed, and nobody can change their own role.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "staff", "staff", 30);
    const input = await readJson(req, staffActionSchema);

    const devLink = await mutateStore((data) => {
      switch (input.action) {
        case "invite": {
          if (data.staff.some((s) => s.email.toLowerCase() === input.email)) {
            throw new ApiError(409, "exists", "That email already has admin access.", { email: ["Already on the team"] });
          }
          const { token, hash } = newToken();
          data.staff.push({
            id: `s-${randomUUID().slice(0, 8)}`,
            email: input.email,
            name: input.name,
            role: input.role,
            status: "invited",
            twoStep: false,
            passwordHash: "",
            inviteToken: { hash, expiresAt: Date.now() + INVITE_TTL_MS },
          });
          logActivity(data, staff.name, `invited ${input.name} as ${staffRoleLabels[input.role]}`);
          return inviteLink(req, token);
        }
        case "resend": {
          const s = data.staff.find((x) => x.id === input.id);
          if (!s || s.status !== "invited") throw new ApiError(409, "not_invited", "Only pending invites can be sent again.");
          const { token, hash } = newToken();
          s.inviteToken = { hash, expiresAt: Date.now() + INVITE_TTL_MS };
          logActivity(data, staff.name, `made a new invite link for ${s.name}`);
          return inviteLink(req, token);
        }
        case "role": {
          const s = data.staff.find((x) => x.id === input.id);
          if (!s) throw new ApiError(404, "not_found", "We couldn't find that staff member.");
          if (s.id === staff.id) throw new ApiError(409, "self", "You can't change your own role. Ask another super admin.");
          if (s.role === "super_admin" && input.role !== "super_admin" && superAdmins(data).length <= 1) {
            throw new ApiError(409, "last_admin", "Keep at least one super admin.");
          }
          s.role = input.role;
          logActivity(data, staff.name, `made ${s.name} ${staffRoleLabels[input.role]}`);
          return undefined;
        }
        case "remove": {
          const s = data.staff.find((x) => x.id === input.id);
          if (!s) throw new ApiError(404, "not_found", "We couldn't find that staff member.");
          if (s.id === staff.id) throw new ApiError(409, "self", "You can't remove yourself.");
          if (s.role === "super_admin" && superAdmins(data).length <= 1) throw new ApiError(409, "last_admin", "Keep at least one super admin.");
          data.staff = data.staff.filter((x) => x.id !== s.id);
          logActivity(data, staff.name, s.status === "invited" ? `cancelled the invite for ${s.name}` : `removed admin access for ${s.name}`);
          return undefined;
        }
      }
    });
    return json({ ok: true, devLink });
  });
}
