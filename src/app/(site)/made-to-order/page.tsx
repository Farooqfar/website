import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import EnquiryForm from "@/components/content/EnquiryForm";
import CtaBand from "@/components/content/CtaBand";
import { MadeToOrderSteps, MadeToOrderSwitcher, leadTimeLabel } from "@/components/made-to-order/MadeToOrderNav";
import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import Icon from "@/components/ui/Icon";
import { siteConfig } from "@/config/site";
import { madeToOrderProducts } from "@/config/made-to-order";
import { getMadeToOrderRange } from "@/lib/catalog/service";

export const metadata: Metadata = {
  title: "Made to order",
  description: "YKK zips, Coats threads, VELCRO® Brand hook and loop and ribbons cut, matched and packed to your specification.",
  alternates: { canonical: "/made-to-order" },
};

const links: Record<string, string> = {
  zips: "Specify your zips",
  threads: "Specify your threads",
  velcro: "Specify your hook and loop",
  ribbons: "Specify your ribbons",
};

export default async function MadeToOrderPage() {
  const ranges = await Promise.all(madeToOrderProducts.map((p) => getMadeToOrderRange(p.categorySlug)));
  const { contact } = siteConfig;

  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="Special services"
        title="Made to order"
        banner="/images/home/range-metal.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Made to order" }]}
      />
      <MadeToOrderSwitcher />

      <section aria-labelledby="mto-title" className="mx-auto max-w-site px-4 py-20 md:px-8 lg:py-24 xl:px-gutter">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-20">
          <SplitHeading as="h2" id="mto-title" className="text-[32px]/[1.15] font-light text-navy sm:text-[48px]/[1.1]">
            Tell us your specification. We cut, match and pack it to order.
          </SplitHeading>
          <p className="text-base/7 font-light text-body lg:pb-2">
            Start from a product in our range and tell us the length, colour, finish and quantity. Our team replies with a price, the
            minimum order and the lead time.
          </p>
        </div>

        <Reveal as="ul" className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4" stagger={0.08}>
          {madeToOrderProducts.map((p, i) => {
            const range = ranges[i];
            return (
              <li key={p.slug} data-reveal>
                <article className="group relative flex h-full flex-col">
                  <div className="relative flex h-64 items-center justify-center overflow-hidden bg-[#f2f4f7] transition-colors duration-500 group-hover:bg-[#e9edf3] sm:h-[320px]">
                    <span
                      aria-hidden="true"
                      className="absolute top-[72%] h-3.5 w-[46%] rounded-[50%] bg-[#0c1e36]/20 blur-[6px] transition-transform duration-500 group-hover:scale-x-90"
                    />
                    <Image
                      src={p.art}
                      alt=""
                      width={p.artWidth}
                      height={180}
                      className="relative -mt-6 h-[150px] w-auto transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:-rotate-3 sm:h-[190px]"
                    />
                  </div>
                  <h3 className="mt-5 text-lg/6 text-[#0b2d5b]">{p.name}</h3>
                  <p className="mt-1.5 flex-1 text-sm/6 text-[#64748b]">{p.intro.split(". ")[0]}.</p>
                  <dl className="mt-4 flex gap-6 border-t border-[#e2e6ec] pt-4 text-[13px]/5">
                    <div>
                      <dt className="text-muted">Lead time</dt>
                      <dd className="mt-0.5 font-medium text-navy tabular-nums">{leadTimeLabel(range.leadTimeWeeks)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Start from</dt>
                      <dd className="mt-0.5 font-medium text-navy tabular-nums">
                        {range.products.length} {range.products.length === 1 ? "product" : "products"}
                      </dd>
                    </div>
                  </dl>
                  <Link
                    href={`/made-to-order/${p.slug}`}
                    className="mt-auto inline-flex items-center gap-2 pt-5 text-sm/5 font-semibold text-[#0b2d5b] underline decoration-1 underline-offset-4 after:absolute after:inset-0"
                  >
                    {links[p.slug]}
                    <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </article>
              </li>
            );
          })}
        </Reveal>
      </section>

      <section aria-labelledby="steps-title" className="bg-[#f2f4f7] py-20 lg:py-24">
        <div className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
          <SectionHeading id="steps-title" eyebrow="How it works" title="From your specification to delivery" titleSize="lg" />
          <MadeToOrderSteps />
        </div>
      </section>

      <section id="spec" className="mx-auto grid max-w-site scroll-mt-28 gap-14 px-4 py-20 md:px-8 lg:grid-cols-[1fr_1.35fr] lg:gap-20 lg:py-28 xl:px-gutter">
        <div>
          <SectionHeading id="mto-form" eyebrow="Not sure where to start?" title="Describe what you need" titleSize="md" />
          <p className="mt-5 text-base/7 font-light text-body">
            Send us your specification, a sample or a photo and we&apos;ll find the closest product. {contact.replyTime}
          </p>
          <ul className="mt-8 space-y-3">
            <li>
              <Link
                href="/collections/master-colour-cards"
                className="group flex items-center gap-4 border border-[#e2e6ec] p-4 transition-colors duration-300 hover:border-navy"
              >
                <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                  <Icon name="palette" size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm/5 font-semibold text-navy">Master colour cards</span>
                  <span className="block text-[13px]/5 text-muted">Match tape and thread shades before you order</span>
                </span>
                <Icon name="arrowRight" size={18} className="text-navy transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${contact.email}`}
                className="group flex items-center gap-4 border border-[#e2e6ec] p-4 transition-colors duration-300 hover:border-navy"
              >
                <span className="grid size-11 shrink-0 place-items-center bg-[#f1f5f9] text-navy">
                  <Icon name="mail" size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm/5 font-semibold text-navy">Email our sales team</span>
                  <span className="block text-[13px]/5 text-muted">{contact.email}</span>
                </span>
                <Icon name="arrowRight" size={18} className="text-navy transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            </li>
          </ul>
        </div>
        <div className="border border-[#e2e6ec] p-6 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-10">
          <h2 className="text-2xl/8 font-light text-navy">Send your specification</h2>
          <p className="mt-1 mb-8 text-sm/6 text-muted">We reply with a price, the minimum order and the lead time.</p>
          <EnquiryForm
            topic="made-to-order"
            extra={[
              { name: "range", label: "Range", type: "select", options: madeToOrderProducts.map((p) => p.name).concat("Something else") },
              { name: "quantity", label: "Quantity", type: "number", placeholder: "For example 500" },
            ]}
            messageLabel="Your specification"
            messagePlaceholder="Length, colour, finish, packing, and when you need it."
            submitLabel="Send specification"
          />
        </div>
      </section>

      <CtaBand
        title="Want your logo on the puller?"
        text="We develop branded pullers and sliders with your designers, from first sample to production."
        primary={{ label: "Logo development", href: "/logo-development" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </main>
  );
}
