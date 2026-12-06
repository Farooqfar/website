import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import RegisterForm from "@/components/account/RegisterForm";
import CtaBand from "@/components/content/CtaBand";
import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Trade account",
  description: "Apply for an A&N Trimmings trade account: trade prices, 30-day terms, quick order by SKU, quotes and PDF invoices.",
  alternates: { canonical: "/trade-account" },
};

// What the trade portal does (from the proposal's B2B scope)
const benefits: { icon: IconName; title: string; text: string }[] = [
  { icon: "tag", title: "Trade prices", text: "Your price list on every product, with quantity breaks, once you sign in." },
  { icon: "wallet", title: "Pay on account", text: "Approved accounts order on 30-day terms within a credit limit." },
  { icon: "list", title: "Quick order", text: "Order by SKU or paste a list from your spreadsheet." },
  { icon: "clipboardCheck", title: "Quotes for large runs", text: "Ask for a price on big quantities and turn the quote into an order." },
  { icon: "document", title: "Invoices and history", text: "Every order with PDF invoices, tracking and one-click reorder." },
  { icon: "users", title: "A team that knows trims", text: "Specification help, colour matching and made-to-order work." },
];

// The steps are a real sequence, so they're numbered.
// PLACEHOLDER: the review time is the reply time from the contact details; confirm with the client.
const steps = [
  { title: "Apply online", text: "Tell us about your business. It takes about two minutes." },
  { title: "We check your details", text: "Our team reviews your application, usually within one working day." },
  { title: "Your trade prices switch on", text: "We email you, and your prices and terms show when you sign in." },
];

export default function TradeAccountPage() {
  const { contact } = siteConfig;
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="For businesses"
        title="Trade account"
        banner="/images/home/sector-store-groups.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Trade account" }]}
      />

      <section className="mx-auto max-w-site px-4 py-20 md:px-8 lg:py-24 xl:px-gutter">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-20">
          <SplitHeading as="h2" className="text-[32px]/[1.15] font-light text-navy sm:text-[48px]/[1.1]">
            Trade prices and terms for manufacturers, designers and resellers
          </SplitHeading>
          <p className="text-base/7 font-light text-body lg:pb-2">
            A trade account gives your team its own prices, payment on account and the tools to reorder fast, in the same shop
            your buyers already use.
          </p>
        </div>

        <Reveal as="ul" className="mt-14 grid gap-px border border-[#e2e6ec] bg-[#e2e6ec] sm:grid-cols-2 lg:grid-cols-3" stagger={0.06}>
          {benefits.map((b) => (
            <li key={b.title} data-reveal className="group bg-white p-7 transition-colors duration-300 hover:bg-[#f6f8fb] sm:p-8">
              <span className="grid size-12 place-items-center bg-[#eef2f7] text-navy transition-[background-color,color] duration-300 group-hover:bg-navy group-hover:text-white">
                <Icon name={b.icon} size={22} />
              </span>
              <h3 className="mt-6 text-lg/6 font-normal text-navy">{b.title}</h3>
              <p className="mt-2 text-sm/6 font-light text-body">{b.text}</p>
            </li>
          ))}
        </Reveal>
      </section>

      <section aria-labelledby="apply-steps" className="bg-[#f2f4f7] py-20 lg:py-24">
        <div className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
          <SectionHeading id="apply-steps" eyebrow="How it works" title="From application to trade prices" titleSize="lg" />
          <Reveal as="ol" className="mt-12 grid gap-px bg-[#dde3eb] md:grid-cols-3" stagger={0.1}>
            {steps.map((s, i) => (
              <li key={s.title} data-reveal className="group bg-[#f2f4f7] p-8 transition-colors duration-300 hover:bg-white">
                <span className="text-[56px]/[1] font-light tracking-[-0.04em] text-[#c3cedd] tabular-nums transition-colors duration-300 group-hover:text-navy">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6 text-lg/6 font-normal text-navy">{s.title}</h3>
                <p className="mt-3 text-sm/6 font-light text-body">{s.text}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section id="apply" className="mx-auto grid max-w-site scroll-mt-28 gap-14 px-4 py-20 md:px-8 lg:grid-cols-[1fr_1.35fr] lg:gap-20 lg:py-28 xl:px-gutter">
        <div>
          <SectionHeading id="apply-title" eyebrow="Apply" title="Open a trade account" titleSize="md" />
          <p className="mt-5 text-base/7 font-light text-body">
            Use your work email and your company&apos;s registered name. A VAT number helps us approve you faster.
          </p>
          <ul className="mt-8 space-y-3">
            <li>
              <Link
                href="/trade/login"
                className="group flex items-center gap-4 border border-[#e2e6ec] p-4 transition-colors duration-300 hover:border-navy"
              >
                <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                  <Icon name="login" size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm/5 font-semibold text-navy">Already approved?</span>
                  <span className="block text-[13px]/5 text-muted">Sign in to the trade portal</span>
                </span>
                <Icon name="arrowRight" size={18} className="text-navy transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${contact.tradeEmail}`}
                className="group flex items-center gap-4 border border-[#e2e6ec] p-4 transition-colors duration-300 hover:border-navy"
              >
                <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                  <Icon name="mail" size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm/5 font-semibold text-navy">Questions first?</span>
                  <span className="block text-[13px]/5 text-muted">{contact.tradeEmail}</span>
                </span>
                <Icon name="arrowRight" size={18} className="text-navy transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            </li>
          </ul>
        </div>
        <div className="border border-[#e2e6ec] p-6 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-10">
          <h2 className="text-2xl/8 font-light text-navy">Your business details</h2>
          <p className="mt-1 mb-8 text-sm/6 text-muted">Fields without &ldquo;Optional&rdquo; are needed.</p>
          <Suspense fallback={<div className="h-[640px] animate-pulse bg-surface" />}>
            <RegisterForm lockType="trade" />
          </Suspense>
        </div>
      </section>

      <CtaBand
        title="Need something made to your specification?"
        text="Zips cut to length, threads matched to your colour card, and your logo on the puller."
        primary={{ label: "Made to order", href: "/made-to-order" }}
        secondary={{ label: "Logo development", href: "/logo-development" }}
      />
    </main>
  );
}
