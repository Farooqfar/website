import type { Metadata } from "next";
import Link from "next/link";
import PlainPage from "@/components/content/PlainPage";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What information A&N Trimmings collects through this website, why, and the one cookie it uses.",
  alternates: { canonical: "/privacy" },
};

// PLACEHOLDER: a plain summary of what this website actually does (the
// enquiry, account and checkout forms, and the single session cookie set in
// lib/server/session.ts). The client's own privacy policy wording must
// replace it before launch, and it must change if analytics are added.
export default function PrivacyPage() {
  return (
    <PlainPage
      eyebrow="Your information"
      title="Privacy"
      intro="What A&N Trimmings collects through this website, why we need it and the choices you have."
      sections={[
        {
          title: "What we collect",
          body: (
            <ul>
              <li>When you send an enquiry: your name, email address and message, plus your company and phone number if you give them.</li>
              <li>When you open an account or place an order: your name, email address, delivery and billing addresses, and the orders you place.</li>
              <li>For trade accounts: your company details and the pricing and payment terms we agree with you.</li>
            </ul>
          ),
        },
        {
          title: "Why we use it",
          body: <p>To answer your enquiries, process and deliver your orders, run your account and send the quotations and invoices you ask for.</p>,
        },
        {
          title: "Cookies",
          body: (
            <p>
              This website sets one cookie. It keeps your basket, your sign-in and our security checks working while you browse, and it lasts 30 days. We
              don&apos;t use advertising or analytics cookies.
            </p>
          ),
        },
        {
          title: "Your choices",
          body: (
            <p>
              You can ask us what information we hold about you, and ask us to correct or delete it. <Link href="/contact">Contact us</Link> and we&apos;ll reply
              within one working day.
            </p>
          ),
        },
      ]}
    />
  );
}
