import type { NextRequest } from "next/server";
import { accountSchema } from "@/lib/forms/schemas";
import { customerFor } from "@/lib/server/auth";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { toSessionState } from "@/lib/server/shop";
import { mutateStore } from "@/lib/server/store";

// PATCH /api/account { name?, phone?, company?, marketing? }: the signed-in
// customer's own details. Price list, terms and status are admin-only.
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "account");
    const input = await readJson(req, accountSchema.omit({ address: true }));
    const customer = await customerFor(session.customerId);
    await mutateStore((data) => {
      const record = data.customers.find((c) => c.id === customer.id);
      if (!record) return;
      if (input.name) record.name = input.name;
      if (input.phone !== undefined) record.phone = input.phone || undefined;
      if (input.company !== undefined && record.type === "retail") record.company = input.company || undefined;
      if (input.marketing !== undefined) record.marketing = input.marketing;
    });
    return json(await toSessionState(session));
  });
}
