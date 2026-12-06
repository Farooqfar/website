import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthShell from "@/components/account/AuthShell";
import RegisterForm from "@/components/account/RegisterForm";
import { customerAside } from "@/components/account/authAsides";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create an A&N Trimmings account to order online, track orders and reorder in one click.",
  alternates: { canonical: "/account/register" },
};

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Create an account"
      title="Join A&N Trimmings"
      intro="Order online, track every order and reorder in one click. Businesses can apply for trade prices."
      aside={customerAside}
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/account/login" className="font-semibold text-navy underline underline-offset-4">
            Sign in
          </Link>
        </p>
      }
    >
      <Suspense fallback={<div className="h-[640px] animate-pulse bg-surface" />}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
