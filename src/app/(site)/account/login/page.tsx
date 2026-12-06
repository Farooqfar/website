import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthShell from "@/components/account/AuthShell";
import LoginForm from "@/components/account/LoginForm";
import { customerAside } from "@/components/account/authAsides";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your A&N Trimmings account to see your orders, invoices and saved addresses.",
  alternates: { canonical: "/account/login" },
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Customer login"
      title="Sign in to your account"
      intro="Your orders, invoices, saved addresses and saved products."
      aside={customerAside}
      footer={
        <div className="grid gap-2">
          <p>
            New to A&amp;N?{" "}
            <Link href="/account/register" className="font-semibold text-navy underline underline-offset-4">
              Create an account
            </Link>
          </p>
          <p>
            Buying for a business?{" "}
            <Link href="/trade/login" className="font-semibold text-navy underline underline-offset-4">
              Trade (B2B) login
            </Link>
          </p>
        </div>
      }
    >
      <Suspense fallback={<div className="h-72 animate-pulse bg-surface" />}>
        <LoginForm portal="retail" />
      </Suspense>
    </AuthShell>
  );
}
