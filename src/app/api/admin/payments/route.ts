import type { NextRequest } from "next/server";
import { paymentsSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

// PATCH /api/admin/payments: payment methods offered at checkout, VAT,
// invoice wording and the defaults for accounts on 30-day terms
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "settings", "payments");
    const input = await readJson(req, paymentsSchema);
    if (!Object.values(input.payments).some(Boolean)) {
      throw new ApiError(422, "no_methods", "Keep at least one way to pay switched on.");
    }
    await mutateStore((data) => {
      Object.assign(data.settings, { ...input, vatNumber: input.vatNumber.replace(/\s/g, "").toUpperCase() });
      logActivity(data, staff.name, "changed payments and VAT");
    });
    expire(cacheTags.settings);
    return json({ ok: true });
  });
}
