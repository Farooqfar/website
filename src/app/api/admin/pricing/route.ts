import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { productIn } from "@/lib/catalog/source";
import { formatPrice } from "@/lib/format";
import { pricingActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";


// PATCH /api/admin/pricing { action, ... }
// Order minimums (checked at checkout), price list discounts (trade prices
// everywhere), quantity tiers per product and prices agreed with one
// customer (basket and checkout).
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "pricing", "pricing");
    const input = await readJson(req, pricingActionSchema, 32 * 1024);

    await mutateStore((data) => {
      switch (input.action) {
        case "minimums":
          data.settings.minOrderValue = input.minOrderValue;
          data.settings.retailMinOrderValue = input.retailMinOrderValue;
          data.settings.defaultMoq = input.defaultMoq;
          logActivity(data, staff.name, "changed the order minimums");
          break;
        case "list": {
          const list = data.priceLists.find((l) => l.id === input.id);
          if (!list) throw new ApiError(404, "not_found", "We couldn't find that price list.");
          if (input.id === "retail" && input.discount !== 0) {
            throw new ApiError(422, "retail", "Retail is the list price, so it has no discount.", { discount: ["Retail stays at 0%"] });
          }
          Object.assign(list, { note: input.note, appliesTo: input.appliesTo, discount: input.discount });
          logActivity(data, staff.name, `set ${list.name} to ${Math.round(input.discount * 100)}% off retail`);
          break;
        }
        case "tiers": {
          const product = productIn(data, input.slug);
          if (!product) throw new ApiError(404, "not_found", "We couldn't find that product.");
          if (input.tiers[0].min !== 1) throw new ApiError(422, "first_tier", "The first tier starts at 1.");
          const tiers = input.tiers.map((t, i, list) => ({ min: t.min, max: i < list.length - 1 ? list[i + 1].min - 1 : null, price: t.price }));
          data.productEdits[input.slug] = { ...data.productEdits[input.slug], tiers, updatedAt: new Date().toISOString(), updatedBy: staff.name };
          logActivity(data, staff.name, `changed tier prices on ${data.productEdits[input.slug].name ?? product.name}`);
          break;
        }
        case "agreed_save": {
          const customer = data.customers.find((c) => c.id === input.customerId);
          const product = productIn(data, input.slug);
          if (!customer) throw new ApiError(422, "customer", "Pick a customer.", { customerId: ["Pick a customer"] });
          if (!product) throw new ApiError(422, "product", "Pick a product.", { slug: ["Pick a product"] });
          const validUntil = input.validUntil ? new Date(`${input.validUntil}T23:59:59`).toISOString() : null;
          const existing = input.id ? data.customerPrices.find((p) => p.id === input.id) : undefined;
          if (input.id && !existing) throw new ApiError(404, "not_found", "That agreed price no longer exists.");
          const clash = data.customerPrices.find((p) => p.customerId === input.customerId && p.slug === input.slug && p.id !== input.id);
          if (clash) throw new ApiError(409, "exists", "This customer already has a price for that product. Edit it instead.");
          if (existing) Object.assign(existing, { customerId: input.customerId, slug: input.slug, price: input.price, validUntil });
          else data.customerPrices.push({ id: `cp-${randomUUID().slice(0, 8)}`, customerId: input.customerId, slug: input.slug, price: input.price, validUntil });
          logActivity(data, staff.name, `agreed ${formatPrice(input.price)} on ${product.name} for ${customer.company ?? customer.name}`);
          break;
        }
        case "agreed_remove": {
          const before = data.customerPrices.length;
          data.customerPrices = data.customerPrices.filter((p) => p.id !== input.id);
          if (data.customerPrices.length === before) throw new ApiError(404, "not_found", "That agreed price no longer exists.");
          logActivity(data, staff.name, "removed an agreed price");
          break;
        }
      }
    });
    expire(cacheTags.catalog, cacheTags.settings);
    return json({ ok: true });
  });
}
