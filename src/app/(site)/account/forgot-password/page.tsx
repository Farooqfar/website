import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/account/AuthShell";
import { ForgotPasswordForm } from "@/components/account/PasswordForms";
import { customerAside } from "@/components/account/authAsides";

export const metadata: Metadata = {
  title: "Forgot your password?",
  alternates: { canonical: "/account/forgot-password" },
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password help"
      title="Forgot your password?"
      intro="Enter the email you sign in with and we'll send you a link to choose a new one."
      aside={customerAside}
    >
      <Suspense fallback={<div className="h-40 animate-pulse bg-surface" />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
