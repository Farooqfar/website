import type { NextRequest } from "next/server";
import { modelActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

const MAX_MB = 4;

// PATCH /api/admin/models { id, action }: approve a model in review, take
// one offline or put it back. Files over the 4 MB rule can't go live.
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "products", "models");
    const input = await readJson(req, modelActionSchema);
    const model = await mutateStore((data) => {
      const m = data.models.find((x) => x.id === input.id);
      if (!m) throw new ApiError(404, "not_found", "We couldn't find that model.");
      if (input.action === "offline") {
        if (m.status !== "live") throw new ApiError(409, "not_live", "This model isn't live.");
        m.status = "review";
      } else {
        if (!m.file) throw new ApiError(409, "no_file", "Upload a file first.");
        if ((m.sizeMb ?? 0) > MAX_MB) throw new ApiError(409, "too_large", `This file is over ${MAX_MB} MB. Upload a smaller one.`);
        m.status = "live";
      }
      m.updatedAt = new Date().toISOString();
      logActivity(data, staff.name, `${input.action === "offline" ? "took offline" : "published"} the 3D model ${m.file}`);
      return m;
    });
    return json({ model });
  });
}
