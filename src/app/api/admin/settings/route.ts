import type { NextRequest } from "next/server";
import { staffEmails, customerEmails } from "@/config/admin";
import { settingsSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

const emailKeys = new Set([...staffEmails, ...customerEmails].map((e) => e.key));

// PATCH /api/admin/settings: store details, the website switches
// (announcement bar, stock on product pages, maintenance mode), emails and
// privacy. Content and settings caches expire so the site follows at once.
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "settings", "settings");
    const input = await readJson(req, settingsSchema);
    const notifications = Object.fromEntries(Object.entries(input.notifications).filter(([k]) => emailKeys.has(k)));
    await mutateStore((data) => {
      const wasMaintenance = data.settings.maintenance;
      Object.assign(data.settings, { ...input, notifications: { ...data.settings.notifications, ...notifications } });
      logActivity(
        data,
        staff.name,
        input.maintenance !== wasMaintenance ? `turned maintenance mode ${input.maintenance ? "on" : "off"}` : "changed the store settings",
      );
    });
    expire(cacheTags.settings, cacheTags.content);
    return json({ ok: true });
  });
}
