import type { Metadata } from "next";
import Image from "next/image";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import EnquiryForm from "@/components/content/EnquiryForm";
import FaqList from "@/components/content/FaqList";
import CtaBand from "@/components/content/CtaBand";
import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import ServiceTiles from "@/components/home/ServiceTiles";
import { expertise } from "@/config/home";

export const metadata: Metadata = {
  title: "Customer logo development",
  description: "Your logo on zip pullers and sliders, developed with your designers from first sample to production.",
  alternates: { canonical: "/logo-development" },
};

// The steps are a real sequence, so they're numbered.
// PLACEHOLDER: step wording and the FAQ answers are written from the
// homepage's service description; confirm them with the client.
const steps = [
  { title: "Send your artwork", text: "Share your logo and the zip or slider you have in mind. A vector file works best; a clear image is fine to start." },
  { title: "Design and quote", text: "We develop the puller or slider design with your designers and send a quote for your quantities." },
  { title: "Approve a sample", text: "You check a first sample for shape, finish and colour before anything goes into production." },
  { title: "Production and delivery", text: "Your branded parts are made and delivered with your order, through our supply chain." },
];

const faqs = [
  { question: "What artwork do you need?", answer: "A vector file (AI, EPS, PDF or SVG) gives the cleanest result. If you only have an image, send it and we'll advise." },
  { question: "Can my logo match our brand colours?", answer: "Yes. Colour matching is part of the service: tell us your colour references and we'll match the finish and the tape." },
  { question: "Is there a minimum quantity?", answer: "Branded parts are made to order, so there's a minimum per design. We'll confirm it with your quote." },
  { question: "Can you deliver to our factories abroad?", answer: "Yes. We support your supply chain from order to delivery, in the UK and internationally." },
];

export default function LogoDevelopmentPage() {
  const { service } = expertise;
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="Special services"
        title="Logo development"
        banner="/images/home/logo-development.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About us", href: "/about" }, { label: "Logo development" }]}
      />

      <section className="mx-auto grid max-w-site items-center gap-12 px-4 py-20 md:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28 xl:px-gutter">
        <Reveal className="group relative aspect-[640/460] overflow-hidden bg-surface">
          <Image
            src={service.image.src}
            alt={service.image.alt}
            fill
            sizes="(min-width: 1024px) 640px, 100vw"
            className="object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </Reveal>
        <div>
          <p className="text-[13px]/5 font-bold tracking-[0.25em] text-[#0b2d5b] uppercase">{service.eyebrow}</p>
          <SplitHeading as="h2" className="mt-4 text-[34px]/[1.15] font-light text-navy sm:text-[44px]/[1.1]">
            Your logo on every zip you ship
          </SplitHeading>
          <p className="mt-5 max-w-[520px] text-lg/8 font-light text-body">{service.text}</p>
          <ServiceTiles items={service.list} className="mt-10" />
        </div>
      </section>

      <section aria-labelledby="steps-title" className="bg-[#f2f4f7] py-20 lg:py-24">
        <div className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
          <SectionHeading id="steps-title" eyebrow="How it works" title="From artwork to production" titleSize="lg" />
          <Reveal as="ol" className="mt-12 grid gap-px bg-[#dde3eb] sm:grid-cols-2 lg:grid-cols-4" stagger={0.1}>
            {steps.map((step, i) => (
              <li key={step.title} data-reveal className="group bg-[#f2f4f7] p-8 transition-colors duration-300 hover:bg-white">
                <span className="text-[56px]/[1] font-light tracking-[-0.04em] text-[#c3cedd] transition-colors duration-300 group-hover:text-navy">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6 text-lg/6 font-normal text-navy">{step.title}</h3>
                <p className="mt-3 text-sm/6 font-light text-body">{step.text}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="mx-auto grid max-w-site gap-14 px-4 py-20 md:px-8 lg:grid-cols-[1fr_1.3fr] lg:gap-20 lg:py-28 xl:px-gutter">
        <div>
          <SectionHeading id="logo-faq" eyebrow="Questions" title="Before you start" titleSize="md" />
          <FaqList items={faqs} className="mt-8" />
        </div>
        <div className="border border-[#e2e6ec] p-6 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-10">
          <h2 className="text-2xl/8 font-light text-navy">Ask about logo development</h2>
          <p className="mt-1 mb-8 text-sm/6 text-muted">Tell us what you&apos;d like branded and we&apos;ll come back with a design and a quote.</p>
          <EnquiryForm
            topic="logo-development"
            extra={[
              { name: "parts", label: "What should carry your logo?", type: "select", options: ["Zip pullers", "Sliders", "Pullers and sliders", "Not sure yet"] },
              { name: "quantity", label: "Quantity", type: "number", placeholder: "For example 5000", optional: true },
              { name: "artwork", label: "Link to your artwork", placeholder: "Shared drive or website link", optional: true },
              { name: "deadline", label: "When do you need it?", placeholder: "For example March 2027", optional: true },
            ]}
            messageLabel="About your project"
            messagePlaceholder="The garments or products, finish you like, colours, and anything we should know."
            submitLabel="Send to our team"
          />
        </div>
      </section>

      <CtaBand
        title="Need zips cut to your specification too?"
        text="We cut, match and pack zips, threads, hook and loop and ribbons to order."
        primary={{ label: "Made to order", href: "/made-to-order" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </main>
  );
}
