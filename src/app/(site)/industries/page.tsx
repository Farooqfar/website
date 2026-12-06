import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import CtaBand from "@/components/content/CtaBand";
import Reveal from "@/components/motion/Reveal";
import Icon from "@/components/ui/Icon";
import MaskIcon from "@/components/ui/MaskIcon";
import { industries } from "@/lib/content/industries";

export const metadata: Metadata = {
  title: "Industries we supply",
  description:
    "Zips, threads, hook and loop and trims for fashion, workwear, sports, furniture, automotive, medical, marine and more. See what A&N supplies to your sector.",
  alternates: { canonical: "/industries" },
};

// All twelve sectors, each linking to its own page
export default function IndustriesPage() {
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="Who we supply"
        title="Industries"
        banner="/images/home/sector-manufacturing.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Industries" }]}
      />

      <section aria-labelledby="industries-title" className="mx-auto max-w-site px-4 py-16 md:px-8 lg:py-24 xl:px-gutter">
        <SectionHeading
          id="industries-title"
          eyebrow="Shop by industry"
          title="Trims chosen for your sector"
          titleSize="lg"
          aside="What each sector buys from us, and the ranges we recommend"
          asideStyle="plain"
        />
        <Reveal as="ul" className="mt-12 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3" stagger={0.05} y={16}>
          {industries.map((industry) => (
            <li key={industry.slug} data-reveal>
              <Link
                href={`/industries/${industry.slug}`}
                className="group flex h-full flex-col bg-[#f5f7fa] p-6 transition-[background-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_2px_6px_rgb(11_42_91/0.06),0_28px_48px_-22px_rgb(11_42_91/0.3)] sm:p-7"
              >
                <span className="grid size-12 place-items-center bg-white text-[#0b2d5b] transition-colors duration-300 group-hover:bg-navy group-hover:text-white">
                  <MaskIcon src={industry.icon} size={22} />
                </span>
                <span className="mt-6 text-lg/6 font-normal text-navy">{industry.name}</span>
                <span className="mt-2 flex-1 text-sm/6 font-light text-body">{industry.intro}</span>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-navy">
                  How we supply this sector
                  <Icon name="arrowRight" size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </Reveal>
      </section>

      <CtaBand
        title="Not sure what your sector needs?"
        text="Tell us what you make and our team will suggest zips, threads and fastenings that meet your specification."
        primary={{ label: "Send a trade enquiry", href: "/contact?topic=trade" }}
        secondary={{ label: "Open a trade account", href: "/trade-account" }}
      />
    </main>
  );
}
