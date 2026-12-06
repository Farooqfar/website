import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PageHero from "@/components/shop/PageHero";
import PageHeroSkeleton from "@/components/shop/PageHeroSkeleton";
import SectionHeading from "@/components/home/SectionHeading";
import CtaBand from "@/components/content/CtaBand";
import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import Icon from "@/components/ui/Icon";
import { getIndustry, industries } from "@/lib/content/industries";

export async function generateStaticParams() {
  return industries.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/industries/[slug]">): Promise<Metadata> {
  const industry = getIndustry((await params).slug);
  if (!industry) return {};
  return {
    title: `${industry.name} trims`,
    description: industry.intro,
    alternates: { canonical: `/industries/${industry.slug}` },
  };
}

// One sector: what it needs, the ranges we recommend and the other sectors
async function IndustryDetail({ params }: { params: PageProps<"/industries/[slug]">["params"] }) {
  const { slug } = await params;
  const industry = getIndustry(slug);
  if (!industry) notFound();
  const others = industries.filter((i) => i.slug !== industry.slug);

  return (
    <>
      <PageHero
        eyebrow="Industries"
        title={industry.name}
        banner={industry.banner}
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Industries", href: "/industries" }, { label: industry.name }]}
      />

      <section className="mx-auto grid max-w-site gap-12 px-4 py-16 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-24 xl:px-gutter">
        <div>
          <p className="text-xs/4 font-semibold tracking-[0.25em] text-[#0b2d5b] uppercase">Who we supply</p>
          <SplitHeading as="h2" className="mt-5 text-[30px]/[1.2] font-light text-navy sm:text-[40px]/[1.2]">
            {industry.intro}
          </SplitHeading>
        </div>
        <div className="lg:pt-10">
          <h3 className="text-lg/6 font-semibold text-navy">What this sector needs from us</h3>
          <Reveal as="ul" className="mt-6 space-y-4" stagger={0.08} y={12}>
            {industry.needs.map((need) => (
              <li key={need} data-reveal className="flex items-start gap-4">
                <span className="grid size-8 shrink-0 place-items-center bg-navy text-white">
                  <Icon name="check" size={16} />
                </span>
                <span className="pt-1 text-base/6 font-light text-body">{need}</span>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="picks-title" className="bg-[#f2f4f7] py-16 lg:py-24">
        <div className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
          <SectionHeading id="picks-title" eyebrow="Recommended" title="Ranges we suggest" titleSize="md" />
          <Reveal as="ul" className="mt-10 grid gap-4 sm:gap-5 md:grid-cols-3" stagger={0.08} y={16}>
            {industry.picks.map((pick) => (
              <li key={pick.label} data-reveal>
                <Link
                  href={pick.href}
                  className="group flex h-full flex-col bg-white p-7 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_2px_6px_rgb(11_42_91/0.06),0_28px_48px_-22px_rgb(11_42_91/0.3)]"
                >
                  <span className="text-xl/7 font-normal text-navy">{pick.label}</span>
                  <span className="mt-2 flex-1 text-sm/6 font-light text-body">{pick.note}</span>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-navy">
                    Shop {pick.label}
                    <Icon name="arrowRight" size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="others-title" className="mx-auto max-w-site px-4 py-16 md:px-8 lg:py-20 xl:px-gutter">
        <h2 id="others-title" className="text-2xl/8 font-light text-navy">Other sectors we supply</h2>
        <ul className="mt-6 flex flex-wrap gap-2">
          {others.map((i) => (
            <li key={i.slug}>
              <Link
                href={`/industries/${i.slug}`}
                className="flex h-10 items-center bg-[#f5f7fa] px-4 text-[13px] font-medium text-[#0b2d5b] transition-colors duration-200 hover:bg-navy hover:text-white"
              >
                {i.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand
        title={`Talk to us about ${industry.name}`}
        text="Send us your specification and we'll quote for stock lines and made-to-order trims."
        primary={{ label: "Send a trade enquiry", href: "/contact?topic=trade" }}
        secondary={{ label: "Made to order", href: "/made-to-order" }}
      />
    </>
  );
}

export default function IndustryPage({ params }: PageProps<"/industries/[slug]">) {
  return (
    <main id="main" className="flex-1">
      <Suspense fallback={<PageHeroSkeleton />}>
        <IndustryDetail params={params} />
      </Suspense>
    </main>
  );
}
