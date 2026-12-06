import type { NextRequest } from "next/server";
import { aiActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

// PATCH /api/admin/ai { action, ... }: switch assistants on or off, set how
// they behave and hand over, and mark flagged conversations as reviewed
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "ai", "ai");
    const input = await readJson(req, aiActionSchema);
    await mutateStore((data) => {
      const ai = data.ai;
      switch (input.action) {
        case "assistant": {
          const a = ai.assistants.find((x) => x.id === input.id);
          if (!a) throw new ApiError(404, "not_found", "We couldn't find that assistant.");
          a.live = input.live;
          logActivity(data, staff.name, `switched ${a.name} ${input.live ? "on" : "off"}`);
          break;
        }
        case "behaviour": {
          const { action: _a, ...rest } = input;
          void _a;
          Object.assign(ai, rest);
          logActivity(data, staff.name, "updated the AI hand-over rules");
          break;
        }
        case "review": {
          const c = ai.conversations.find((x) => x.id === input.id);
          if (!c) throw new ApiError(404, "not_found", "We couldn't find that conversation.");
          c.reviewed = true;
          logActivity(data, staff.name, `reviewed the conversation "${c.question}"`);
          break;
        }
      }
    });
    return json({ ok: true });
  });
}
