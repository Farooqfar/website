import type { Metadata } from "next";
import { Suspense } from "react";
import AdminAuthFrame from "@/components/admin/AdminAuthFrame";
import { AcceptInviteForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Welcome" };

export default function AdminWelcomePage() {
  return (
    <AdminAuthFrame title="Welcome to the A&N admin" text="Set a password to finish your invite. The link works once and for 7 days.">
      <Suspense fallback={<div className="h-40" aria-hidden="true" />}>
        <AcceptInviteForm />
      </Suspense>
    </AdminAuthFrame>
  );
}
