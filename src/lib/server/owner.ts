import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { logActivity, type StaffRecord, type StoreData } from "@/lib/server/store";

// The site owner's admin sign-in on the live site, from ADMIN_EMAIL and
// ADMIN_PASSWORD. Set them in the host's environment variables (Vercel), never
// in the code: the GitHub repo is public. A live store starts with no staff,
// so the owner's first sign-in creates their super admin account. Leave either
// empty to turn this off; the password must be at least 12 characters.

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
const password = process.env.ADMIN_PASSWORD ?? "";
const enabled = email.includes("@") && password.length >= 12;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function isOwnerLogin(inputEmail: string, inputPassword: string): boolean {
  if (!enabled) return false;
  // Digests are the same length, so the comparison takes the same time
  const passwordOk = timingSafeEqual(digest(inputPassword), digest(password));
  return passwordOk && inputEmail.trim().toLowerCase() === email;
}

// Finds or creates the owner's account. Runs inside mutateStore().
export function ensureOwner(data: StoreData): StaffRecord {
  const existing = data.staff.find((s) => s.email.toLowerCase() === email);
  if (existing) {
    existing.status = "active";
    return existing;
  }
  const record: StaffRecord = {
    id: "s-owner",
    email,
    name: "Site owner",
    role: "super_admin",
    passwordHash: "",
    lastActiveAt: new Date().toISOString(),
    status: "active",
    twoStep: false,
  };
  data.staff.unshift(record);
  logActivity(data, record.name, "set up the owner's admin account");
  return record;
}
