import type { NextRequest } from "next/server";
import { shippingSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30) || "rate";

// PATCH /api/admin/shipping { zones, dispatchCutOff }
// Delivery zones, their methods and prices, and the free-delivery threshold.
// Checkout prices delivery from these on every request.
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "settings", "shipping");
    const input = await readJson(req, shippingSchema, 32 * 1024);
    await mutateStore((data) => {
      data.shipping = input.zones.map((z) => {
        const ids = new Set<string>();
        const rates = z.rates.map((r) => {
          let id = r.id || slug(r.label);
          while (ids.has(id)) id = `${id}-2`;
          ids.add(id);
          return { id, label: r.label, eta: r.eta, price: r.price };
        });
        // Free delivery applies to the standard method, so every zone keeps one
        if (!rates.some((r) => r.id === "standard")) {
          throw new ApiError(422, "standard", `${z.name} needs its standard delivery method. Edit it rather than removing it.`);
        }
        return { ...z, rates };
      });
      data.settings.dispatchCutOff = input.dispatchCutOff;
      logActivity(data, staff.name, "updated the shipping zones");
    });
    expire(cacheTags.settings);
    return json({ ok: true });
  });
}
