import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PageHero from "@/components/shop/PageHero";
import PageHeroSkeleton from "@/components/shop/PageHeroSkeleton";
import SectionHeading from "@/components/home/SectionHeading";
import CtaBand from "@/components/content/CtaBand";
import RangeGrid from "@/components/made-to-order/RangeGrid";
import SpecForm from "@/components/made-to-order/SpecForm";
import { MadeToOrderSteps, MadeToOrderSwitcher, leadTimeLabel } from "@/components/made-to-order/MadeToOrderNav";
import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { madeToOrderBySlug, madeToOrderProducts, type MadeToOrderSlug } from "@/config/made-to-order";
import { getMadeToOrderRange } from "@/lib/catalog/service";

// One made-to-order product: what can be specified, the catalogue products
// to start from (each opens its product page), and the specification form,
// which opens a quotation in the admin. Prerendered for the four products;
// `params` is read inside <Suspense>.

type Params = PageProps<"/made-to-order/[product]">["params"];

export function generateStaticParams() {
  return madeToOrderProducts.map((p) => ({ product: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/made-to-order/[product]">): Promise<Metadata> {
  const mto = madeToOrderBySlug.get((await params).product as MadeToOrderSlug);
  if (!mto) return {};
  return {
    title: `${mto.name} made to order`,
    description: mto.intro.slice(0, 160),
    alternates: { canonical: `/made-to-order/${mto.slug}` },
  };
}

async function MadeToOrderDetail({ params }: { params: Params }) {
  const mto = madeToOrderBySlug.get((await params).product as MadeToOrderSlug);
  if (!mto) notFound();
  const range = await getMadeToOrderRange(mto.categorySlug);

  const facts = [
    { label: "Lead time", value: leadTimeLabel(range.leadTimeWeeks) },
    { label: "Minimum order", value: range.minOrder ? `From ${range.minOrder.toLocaleString("en-GB")}` : "With your quote" },
    { label: "Start from", value: `${range.products.length} ${range.products.length === 1 ? "product" : "products"}` },
  ];

  return (
    <>
      <PageHero
        eyebrow="Made to order"
        title={mto.name}
        banner={mto.banner}
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Made to order", href: "/made-to-order" }, { label: mto.name }]}
      />
      <MadeToOrderSwitcher current={mto.slug} />

      {/* What you can specify */}
      <section className="mx-auto grid max-w-site items-center gap-12 px-4 py-20 md:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-24 xl:px-gutter">
        <Reveal className="group relative flex h-80 items-center justify-center overflow-hidden bg-[#f2f4f7] sm:h-[460px]">
          <span
            aria-hidden="true"
            className="absolute top-[74%] h-5 w-[42%] rounded-[50%] bg-[#0c1e36]/20 blur-[8px] transition-transform duration-700 group-hover:scale-x-90"
          />
          <Image
            src={mto.art}
            alt=""
            width={mto.artWidth}
            height={180}
            preload
            className="relative -mt-8 h-[200px] w-auto transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-3 group-hover:-rotate-3 sm:h-[280px]"
          />
        </Reveal>

        <div>
          <p className="text-[13px]/5 font-bold tracking-[0.25em] text-[#0b2d5b] uppercase">Your specification</p>
          <SplitHeading as="h2" className="mt-4 text-[32px]/[1.15] font-light text-navy sm:text-[44px]/[1.1]">
            {mto.title}
          </SplitHeading>
          <p className="mt-5 max-w-[560px] text-base/7 font-light text-body sm:text-lg/8">{mto.intro}</p>

          <Reveal as="dl" className="mt-8 grid gap-px border border-[#e2e6ec] bg-[#e2e6ec] sm:grid-cols-2" stagger={0.06} y={12}>
            {mto.specs.map((s) => (
              <div key={s.name} data-reveal className="flex gap-3.5 bg-white p-4">
                <Icon name={s.icon} size={20} className="mt-0.5 shrink-0 text-navy" />
                <div>
                  <dt className="text-sm/5 font-semibold text-navy">{s.name}</dt>
                  <dd className="mt-0.5 text-[13px]/5 text-muted">{s.text}</dd>
                </div>
              </div>
            ))}
          </Reveal>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#e2e6ec] pt-6">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs/4 text-muted">{f.label}</dt>
                <dd className="mt-1.5 text-base/6 font-medium text-[#005696] tabular-nums sm:text-lg/6">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="#spec" arrow>
              Send your specification
            </Button>
            <Button href="#range" variant="outline">
              Browse the range
            </Button>
          </div>
        </div>
      </section>

      {/* Products to start from */}
      <section id="range" aria-labelledby="range-title" className="mx-auto max-w-site scroll-mt-28 px-4 pb-24 md:px-8 xl:px-gutter">
        <SectionHeading
          id="range-title"
          eyebrow="Start from a product"
          title={`Our ${mto.name} range`}
          aside="Open a product for prices and details"
          divider
        />
        <div className="mt-8">
          <RangeGrid range={range} />
        </div>
      </section>

      {/* Specification form */}
      <section id="spec" aria-labelledby="spec-title" className="scroll-mt-28 bg-[#f2f4f7] py-20 lg:py-24">
        <div className="mx-auto grid max-w-site gap-14 px-4 md:px-8 lg:grid-cols-[1fr_1.35fr] lg:gap-20 xl:px-gutter">
          <div>
            <p className="text-[13px]/5 font-bold tracking-[0.25em] text-[#0b2d5b] uppercase">How it works</p>
            <SplitHeading as="h2" id="spec-title" className="mt-4 text-[32px]/[1.15] font-light text-navy sm:text-[40px]/[1.15]">
              From your specification to delivery
            </SplitHeading>
            <MadeToOrderSteps layout="list" />
          </div>
          <div className="bg-white p-6 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-10">
            <h3 className="text-2xl/8 font-light text-navy">{mto.formTitle}</h3>
            <p className="mt-1 mb-8 text-sm/6 text-muted">We reply with a price, the minimum order and the lead time.</p>
            <Suspense fallback={<div className="h-[720px] animate-pulse bg-surface" />}>
              <SpecForm
                products={range.products.map((p) => ({ slug: p.slug, name: p.name }))}
                fallbackProduct={mto.name}
                fields={mto.fields}
                messagePlaceholder={mto.messagePlaceholder}
              />
            </Suspense>
          </div>
        </div>
      </section>

      <CtaBand
        title="Want your logo on the puller?"
        text="We develop branded pullers and sliders with your designers, from first sample to production."
        primary={{ label: "Logo development", href: "/logo-development" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </>
  );
}

function DetailFallback() {
  return (
    <div aria-hidden="true">
      <PageHeroSkeleton />
      <div className="h-18 border-b border-[#e2e6ec]" />
      <div className="mx-auto grid max-w-site gap-12 px-4 py-20 md:px-8 lg:grid-cols-2 xl:px-gutter">
        <div className="h-[460px] animate-pulse bg-surface" />
        <div className="space-y-4">
          <div className="h-10 w-3/4 animate-pulse bg-surface" />
          <div className="h-24 animate-pulse bg-surface" />
          <div className="h-40 animate-pulse bg-surface" />
        </div>
      </div>
    </div>
  );
}

export default function MadeToOrderProductPage({ params }: PageProps<"/made-to-order/[product]">) {
  return (
    <main id="main" className="flex-1">
      <Suspense fallback={<DetailFallback />}>
        <MadeToOrderDetail params={params} />
      </Suspense>
    </main>
  );
}
