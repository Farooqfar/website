import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminAuthFrame from "@/components/admin/AdminAuthFrame";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { currentStaff } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Sign in" };

// Already signed in: straight to the dashboard
async function SignedInCheck() {
  if (await currentStaff()) redirect("/admin");
  return null;
}

export default function AdminLoginPage() {
  return (
    <AdminAuthFrame
      title="Sign in to the admin"
      text="Orders, quotations, products and the website, for the A&N team."
      footer={
        <>
          Forgotten your password? Ask a super admin to send a new invite.
          <br />
          <Link href="/" className="mt-2 inline-block font-medium text-navy hover:underline">
            Back to the store
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <SignedInCheck />
      </Suspense>
      <Suspense fallback={<div className="h-56" aria-hidden="true" />}>
        <AdminLoginForm />
      </Suspense>
    </AdminAuthFrame>
  );
}
