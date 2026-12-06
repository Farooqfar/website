import type { NextRequest } from "next/server";
import { newCustomerSchema } from "@/lib/forms/admin-schemas";
import { newCustomerId } from "@/lib/server/accounts";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore, publicCustomer, type CustomerRecord } from "@/lib/server/store";

// POST /api/admin/customers: staff add an account (a customer who ordered by
// phone, say). It has no password: the customer sets one with "Forgot your
// password?" on the login page.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "customers", "customers-new", 30);
    const input = await readJson(req, newCustomerSchema);
    const customer = await mutateStore((data) => {
      if (data.customers.some((c) => c.email.toLowerCase() === input.email)) {
        throw new ApiError(409, "exists", "There's already an account with that email.", { email: ["Already has an account"] });
      }
      if (input.type === "trade" && !input.company) {
        throw new ApiError(422, "company", "Enter the company name for a trade account.", { company: ["Enter the company name"] });
      }
      const trade = input.type === "trade";
      if (trade && input.terms === "30-days" && input.creditLimit <= 0) {
        throw new ApiError(422, "no_credit", "Set a credit limit for 30-day terms.", { creditLimit: ["Set a credit limit above £0"] });
      }
      const record: CustomerRecord = {
        id: newCustomerId(),
        email: input.email,
        name: input.name,
        company: input.company || undefined,
        type: input.type,
        status: "active",
        priceList: trade ? input.priceList : "retail",
        terms: trade ? input.terms : "card",
        creditLimit: trade && input.terms === "30-days" ? input.creditLimit : 0,
        createdAt: new Date().toISOString(),
        emailVerified: false,
        marketing: false,
        addresses: [],
        passwordHash: "",
      };
      data.customers.unshift(record);
      logActivity(data, staff.name, `added the customer ${record.company ?? record.name}`);
      return publicCustomer(record);
    });
    return json({ customer, redirect: `/admin/customers/${customer.id}` }, { status: 201 });
  });
}
