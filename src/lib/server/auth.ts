import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/server/security";
import { readSession } from "@/lib/server/session";
import { publicCustomer, publicStaff, readStore, type CustomerRecord, type StaffRecord } from "@/lib/server/store";
import { canChange } from "@/config/admin";
import type { AdminArea, Customer, Staff } from "@/lib/store/types";

// Who is signed in. Customers (retail and trade) and staff sign in
// separately; both are remembered on the session (lib/server/session.ts).

function findCustomer(id: string | undefined): CustomerRecord | null {
  if (!id) return null;
  return readStore().customers.find((c) => c.id === id) ?? null;
}

function findStaff(id: string | undefined): StaffRecord | null {
  if (!id) return null;
  return readStore().staff.find((s) => s.id === id) ?? null;
}

export async function currentCustomer(): Promise<Customer | null> {
  const session = await readSession();
  const record = findCustomer(session?.customerId);
  // A suspended or rejected account is signed out on its next request
  if (!record || record.status === "rejected" || record.status === "suspended") return null;
  return publicCustomer(record);
}

export async function currentStaff(): Promise<Staff | null> {
  const session = await readSession();
  const record = findStaff(session?.staffId);
  return record && record.status !== "invited" ? publicStaff(record) : null;
}

// ------------------------------------------------------------ API routes

export function customerFor(customerId: string | undefined): Customer {
  const record = findCustomer(customerId);
  if (!record || record.status === "rejected" || record.status === "suspended") {
    throw new ApiError(401, "signed_out", "Sign in to continue.");
  }
  return publicCustomer(record);
}

export function tradeCustomerFor(customerId: string | undefined): Customer {
  const customer = customerFor(customerId);
  if (customer.type !== "trade" || customer.status !== "active") {
    throw new ApiError(403, "not_trade", "This needs an approved trade account.");
  }
  return customer;
}

// Staff may change an area when their role allows it (config/admin.ts).
// Invited staff who haven't set a password yet can't act.
export function staffFor(staffId: string | undefined, area?: AdminArea): Staff {
  const record = findStaff(staffId);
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
