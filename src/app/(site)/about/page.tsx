import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import OurStory from "@/components/home/OurStory";
import Expertise from "@/components/home/Expertise";
import { Clients } from "@/components/home/ClientsAndFollow";
import CtaBand from "@/components/content/CtaBand";
import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import Icon from "@/components/ui/Icon";
import { story } from "@/config/home";

export const metadata: Metadata = {
  title: "About us",
  description:
    "A&N Trimmings has supplied fasteners, textiles and trimmings since 1968. Main UK supplier of YKK zips, Coats threads and VELCRO® Brand hook and loop.",
  alternates: { canonical: "/about" },
};

// What A&N supplies, from its own story copy (config/home.ts → story)
const supply = [
  { title: "YKK zip fasteners", text: story.chapters[1].text, art: "/images/home/illustrations/ykk-zips.svg", href: "/collections/ykk-zips", link: "Shop YKK zips" },
  { title: "Coats sewing threads", text: story.chapters[2].text, art: "/images/home/illustrations/coats-threads.svg", href: "/collections/coats-threads", link: "Shop Coats threads" },
  { title: "VELCRO® Brand", text: story.chapters[3].text, art: "/images/home/illustrations/velcro.svg", href: "/collections/velcro", link: "Shop VELCRO® Brand" },
  { title: "Ribbons and notions", text: story.chapters[4].text, art: "/images/home/illustrations/ribbons.svg", href: "/collections/ribbons", link: "Shop ribbons" },
];

const facts = [
  { value: "1968", label: "The year A&N Trimmings was established" },
  { value: "UK & EU", label: "Distribution with a global supply and logistics network" },
  { value: "3 brands", label: "Main supplier of YKK, Coats and VELCRO® Brand" },
];

export default function AboutPage() {
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="About us"
        title="A&N Trimmings"
        banner="/images/home/sector-manufacturing.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About us" }]}
      />

      {/* Who we are */}
      <section className="mx-auto grid max-w-site gap-12 px-4 py-20 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-28 xl:px-gutter">
        <div>
          <p className="text-xs/4 font-semibold tracking-[0.25em] text-[#0b2d5b] uppercase">Who we are</p>
          <SplitHeading as="h2" className="mt-5 text-[34px]/[1.15] font-light text-navy sm:text-[48px]/[1.12]">
            The details that make the product, supplied since 1968
          </SplitHeading>
        </div>
        <div>
          <p className="text-lg/8 font-light text-body">{story.chapters[0].text}</p>
          <Reveal as="dl" className="mt-10 grid gap-6 border-t border-[#e2e6ec] pt-8 sm:grid-cols-3" stagger={0.1}>
            {facts.map((f) => (
              <div key={f.value} data-reveal>
                <dt className="text-[32px]/[1.1] font-medium tracking-[-0.02em] text-[#005696]">{f.value}</dt>
                <dd className="mt-2 text-[13px]/5 text-muted">{f.label}</dd>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* What we supply */}
      <section aria-labelledby="supply-title" className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
        <SectionHeading id="supply-title" eyebrow="What we supply" title="Brands we're the main supplier of" titleSize="lg" divider />
        <Reveal as="ul" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" stagger={0.08}>
          {supply.map((s) => (
            <li key={s.title} data-reveal>
              <Link href={s.href} className="group flex h-full flex-col">
                <span className="grid h-52 place-items-center bg-[#f2f4f7]">
                  <Image
                    src={s.art}
                    alt=""
                    width={180}
                    height={140}
                    className="h-28 w-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:-rotate-3"
                  />
                </span>
                <span className="mt-5 text-lg/6 font-normal text-navy">{s.title}</span>
                <span className="mt-2 line-clamp-4 text-sm/6 font-light text-body">{s.text}</span>
                <span className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-navy underline decoration-1 underline-offset-4">
                  {s.link}
                  <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </Reveal>
      </section>

      <div className="pt-24 lg:pt-28">
        <OurStory />
      </div>

      {/* Sustainability */}
      <section className="mx-auto max-w-site px-4 pt-20 md:px-8 lg:pt-24 xl:px-gutter">
        <div className="grid overflow-hidden bg-[#f2f4f7] lg:grid-cols-2">
          <div className="relative min-h-[280px]">
            <Image src="/images/home/story-sea.webp" alt="A zip running out across a calm sea" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="p-8 sm:p-12 lg:p-16">
            <span className="grid size-12 place-items-center bg-white text-[#2f6b5a]">
              <Icon name="leaf" size={24} />
            </span>
            <SplitHeading as="h2" className="mt-6 text-[30px]/[1.2] font-light text-navy sm:text-[40px]/[1.15]">
              Working towards net zero by 2050
            </SplitHeading>
            <p className="mt-5 text-base/7 font-light text-body">{story.chapters[5].text}</p>
          </div>
        </div>
      </section>

      <div className="pt-24 lg:pt-32">
        <Expertise />
      </div>
      <div className="py-24 lg:py-28">
        <Clients />
      </div>

      <CtaBand
        title="Supplying a production run?"
        text="Trade accounts get trade prices, quotes on large quantities and 30-day terms."
        primary={{ label: "Open a trade account", href: "/trade-account" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </main>
  );
}
