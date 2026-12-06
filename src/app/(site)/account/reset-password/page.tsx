import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/account/AuthShell";
import { ResetPasswordForm } from "@/components/account/PasswordForms";
import { customerAside } from "@/components/account/authAsides";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password help"
      title="Choose a new password"
      intro="Use at least 10 characters, with letters and a number."
      aside={customerAside}
    >
      <Suspense fallback={<div className="h-56 animate-pulse bg-surface" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
