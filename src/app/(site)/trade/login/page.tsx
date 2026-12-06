import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AuthShell from "@/components/account/AuthShell";
import LoginForm from "@/components/account/LoginForm";
import { tradeAside } from "@/components/account/authAsides";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Trade (B2B) login",
  description: "Sign in to the A&N Trimmings trade portal for trade prices, quick order, quotes and invoices.",
  alternates: { canonical: "/trade/login" },
  robots: { index: false },
};

export default function TradeLoginPage() {
  return (
    <AuthShell
      eyebrow="Trade (B2B) login"
      title="Sign in to the trade portal"
      intro="Trade prices, quick order, quotes, invoices and your account terms."
      aside={tradeAside}
      footer={
        <div className="grid gap-2">
          <p>
            No trade account yet?{" "}
            <Link href="/trade-account" className="font-semibold text-navy underline underline-offset-4">
              Apply for one
            </Link>
          </p>
          <p>
            Questions about your account? Email{" "}
            <a href={`mailto:${siteConfig.contact.tradeEmail}`} className="font-semibold text-navy underline underline-offset-4">
              {siteConfig.contact.tradeEmail}
            </a>
          </p>
        </div>
      }
    >
      <Suspense fallback={<div className="h-72 animate-pulse bg-surface" />}>
        <LoginForm portal="trade" />
      </Suspense>
    </AuthShell>
  );
}
