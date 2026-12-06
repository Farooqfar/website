import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/server/security";
import { readSession } from "@/lib/server/session";
import { publicCustomer, publicStaff, readStore, type CustomerRecord, type StaffRecord } from "@/lib/server/store";
import { canChange } from "@/config/admin";
import type { AdminArea, Customer, Staff } from "@/lib/store/types";

// Who is signed in. Customers (retail and trade) and staff sign in
// separately; both are remembered on the session (lib/server/session.ts).

async function findCustomer(id: string | undefined): Promise<CustomerRecord | null> {
  if (!id) return null;
  return (await readStore()).customers.find((c) => c.id === id) ?? null;
}

async function findStaff(id: string | undefined): Promise<StaffRecord | null> {
  if (!id) return null;
  return (await readStore()).staff.find((s) => s.id === id) ?? null;
}

export async function currentCustomer(): Promise<Customer | null> {
  const session = await readSession();
  const record = await findCustomer(session?.customerId);
  // A suspended or rejected account is signed out on its next request
  if (!record || record.status === "rejected" || record.status === "suspended") return null;
  return publicCustomer(record);
}

export async function currentStaff(): Promise<Staff | null> {
  const session = await readSession();
  const record = await findStaff(session?.staffId);
  return record && record.status !== "invited" ? publicStaff(record) : null;
}

// ------------------------------------------------------------ API routes

export async function customerFor(customerId: string | undefined): Promise<Customer> {
  const record = await findCustomer(customerId);
  if (!record || record.status === "rejected" || record.status === "suspended") {
    throw new ApiError(401, "signed_out", "Sign in to continue.");
  }
  return publicCustomer(record);
}

export async function tradeCustomerFor(customerId: string | undefined): Promise<Customer> {
  const customer = await customerFor(customerId);
  if (customer.type !== "trade" || customer.status !== "active") {
    throw new ApiError(403, "not_trade", "This needs an approved trade account.");
  }
  return customer;
}

// Staff may change an area when their role allows it (config/admin.ts).
// Invited staff who haven't set a password yet can't act.
export async function staffFor(staffId: string | undefined, area?: AdminArea): Promise<Staff> {
  const record = await findStaff(staffId);
  if (!record || record.status === "invited") throw new ApiError(401, "signed_out", "Sign in to the admin to continue.");
  if (area && !canChange(record.role, area)) {
    throw new ApiError(403, "forbidden", "Your role can't change this. Ask a super admin.");
  }
  return publicStaff(record);
}

// ---------------------------------------------------------------- pages

export async function requireCustomerPage(next: string): Promise<Customer> {
  const customer = await currentCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return customer;
}

export async function requireTradePage(next: string): Promise<Customer> {
  const customer = await currentCustomer();
  if (!customer || customer.type !== "trade") redirect(`/trade/login?next=${encodeURIComponent(next)}`);
  if (customer.status !== "active") redirect("/trade/login?pending=1");
  return customer;
}

export async function requireStaffPage(next: string): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  return staff;
}
