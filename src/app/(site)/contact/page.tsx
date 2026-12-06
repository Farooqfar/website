import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import ContactForm from "@/components/content/ContactForm";
import FaqList from "@/components/content/FaqList";
import Reveal from "@/components/motion/Reveal";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { siteConfig } from "@/config/site";
import { getFaqs } from "@/lib/content/service";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Ask for a quote, a sample or trade pricing. A&N Trimmings replies within one working day.",
  alternates: { canonical: "/contact" },
};

const shortcuts: { label: string; text: string; href: string; icon: IconName }[] = [
  { label: "Track an order", text: "Order number and email", href: "/track-order", icon: "delivery" },
  { label: "Trade account", text: "Trade prices and 30-day terms", href: "/trade-account", icon: "briefcase" },
  { label: "Made to order", text: "Your length, colour and finish", href: "/made-to-order", icon: "scissors" },
  { label: "Logo development", text: "Your logo on pullers", href: "/logo-development", icon: "pen" },
];

export default async function ContactPage() {
  const faqs = (await getFaqs()).slice(0, 5);
  const { contact } = siteConfig;
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="We're here to help"
        title="Contact us"
        banner="/images/home/hero-denim.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact us" }]}
      />

      <section className="mx-auto grid max-w-site gap-14 px-4 py-16 md:px-8 lg:grid-cols-[380px_1fr] lg:gap-20 lg:py-24 xl:px-gutter">
        <aside className="space-y-10">
          <div>
            <h2 className="text-[30px]/[1.2] font-light text-navy">Talk to our team</h2>
            <p className="mt-3 text-[15px]/7 font-light text-body">
              Quotes, samples, colour matching or an order you&apos;ve placed. {contact.replyTime}
            </p>
          </div>

          <dl className="space-y-6 border-t border-[#e2e6ec] pt-8">
            <div className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                <Icon name="mail" size={20} />
              </span>
              <div>
                <dt className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Sales</dt>
                <dd className="mt-1">
                  <a href={`mailto:${contact.email}`} className="link-draw text-[15px] font-medium text-navy">
                    {contact.email}
                  </a>
                </dd>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                <Icon name="briefcase" size={20} />
              </span>
              <div>
                <dt className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Trade accounts</dt>
                <dd className="mt-1">
                  <a href={`mailto:${contact.tradeEmail}`} className="link-draw text-[15px] font-medium text-navy">
                    {contact.tradeEmail}
                  </a>
                </dd>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                <Icon name="clock" size={20} />
              </span>
              <div>
                <dt className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Opening hours</dt>
                <dd className="mt-1 space-y-0.5 text-[15px]/6 text-body">
                  {contact.hours.map((h) => (
                    <p key={h.days}>
                      {h.days}: <span className="font-medium text-navy">{h.time}</span>
                    </p>
                  ))}
                </dd>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                <Icon name="mapPoint" size={20} />
              </span>
              <div>
                <dt className="text-xs/4 font-semibold tracking-[0.12em] text-muted uppercase">Office</dt>
                <dd className="mt-1 text-[15px]/6 text-body">{contact.office}</dd>
              </div>
            </div>
          </dl>

          <Reveal as="ul" className="grid grid-cols-2 gap-3" stagger={0.06} y={12}>
            {shortcuts.map((s) => (
              <li key={s.href} data-reveal>
                <Link
                  href={s.href}
                  className="group flex h-full flex-col border border-[#e2e6ec] p-4 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-navy"
                >
                  <Icon name={s.icon} size={20} className="text-navy" />
                  <span className="mt-3 text-sm/5 font-semibold text-navy">{s.label}</span>
                  <span className="mt-0.5 text-xs/4 text-muted">{s.text}</span>
                </Link>
              </li>
            ))}
          </Reveal>
        </aside>

        <div className="border border-[#e2e6ec] p-6 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-10">
          <h2 className="text-2xl/8 font-light text-navy">Send us a message</h2>
          <p className="mt-1 mb-8 text-sm/6 text-muted">Fields without &ldquo;Optional&rdquo; are needed.</p>
          <Suspense fallback={<div className="h-[640px] animate-pulse bg-surface" />}>
            <ContactForm />
          </Suspense>
        </div>
      </section>

      {faqs.length > 0 && (
        <section aria-labelledby="contact-faq" className="mx-auto max-w-site px-4 pb-24 md:px-8 xl:px-gutter">
          <SectionHeading id="contact-faq" eyebrow="Before you ask" title="Common questions" titleSize="md" divider />
          <FaqList items={faqs} className="mt-6" />
        </section>
      )}
    </main>
  );
}
