import type { NextRequest } from "next/server";
import { customerActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore, publicCustomer } from "@/lib/server/store";

// PATCH /api/admin/customers/:id { action, ... }
// Approve or reject trade applications, set a customer's price list, payment
// terms and credit limit, and suspend or reopen accounts. The storefront
// reads accounts on every request, so prices and access change at once.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/customers/[id]">) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "customers", "customers");
    const { id } = await ctx.params;
    const input = await readJson(req, customerActionSchema);

    const customer = await mutateStore((data) => {
      const c = data.customers.find((x) => x.id === id);
      if (!c) throw new ApiError(404, "not_found", "We couldn't find that customer.");
      const who = c.company ?? c.name;
      const termsCheck = (terms: string, creditLimit: number) => {
        if (terms === "30-days" && creditLimit <= 0) {
          throw new ApiError(422, "no_credit", "Set a credit limit for 30-day terms.", { creditLimit: ["Set a credit limit above £0"] });
        }
      };
      switch (input.action) {
        case "approve":
          if (c.status !== "pending") throw new ApiError(409, "not_pending", "This application has already been answered.");
          termsCheck(input.terms, input.creditLimit);
          Object.assign(c, { type: "trade", status: "active", priceList: input.priceList, terms: input.terms, creditLimit: input.terms === "30-days" ? input.creditLimit : 0 });
          logActivity(data, staff.name, `approved the trade account for ${who}`);
          break;
        case "reject":
          if (c.status !== "pending") throw new ApiError(409, "not_pending", "This application has already been answered.");
          c.status = "rejected";
          logActivity(data, staff.name, `rejected the trade application from ${who}`);
          break;
        case "suspend":
          if (c.status !== "active") throw new ApiError(409, "not_active", "Only an active account can be suspended.");
          c.status = "suspended";
          logActivity(data, staff.name, `suspended ${who}`);
          break;
        case "reactivate":
          if (c.status !== "suspended" && c.status !== "rejected") throw new ApiError(409, "active", "This account is already open.");
          c.status = "active";
          logActivity(data, staff.name, `reopened the account for ${who}`);
          break;
        case "update":
          termsCheck(input.terms, input.creditLimit);
          if (c.type === "retail" && input.priceList !== "retail") {
            throw new ApiError(422, "retail", "Retail customers use the retail price list.", { priceList: ["Retail customers use retail prices"] });
          }
          Object.assign(c, { priceList: input.priceList, terms: input.terms, creditLimit: input.terms === "30-days" ? input.creditLimit : 0 });
          logActivity(data, staff.name, `changed the terms for ${who}`);
          break;
      }
      return publicCustomer(c);
    });
    return json({ customer });
  });
}
