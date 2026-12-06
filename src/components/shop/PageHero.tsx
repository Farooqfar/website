import Image from "next/image";
import Breadcrumbs, { type Crumb } from "@/components/ui/Breadcrumbs";
import HeroMotion from "@/components/shop/HeroMotion";
import SplitHeading from "@/components/motion/SplitHeading";

type PageHeroProps = {
  eyebrow?: string;
  title: string;
  banner: string;
  breadcrumbs: Crumb[];
  // The category banners already have their navy wash; raw photos need one
  overlay?: boolean;
};

// Banner at the top of the category and product list pages: full-bleed
// photo, small tracked eyebrow, big uppercase title, breadcrumb.
export default function PageHero({ eyebrow = "Explore our products", title, banner, breadcrumbs, overlay = false }: PageHeroProps) {
  return (
    <HeroMotion className="relative isolate flex h-60 items-center justify-center overflow-hidden bg-navy text-center text-white sm:h-72 lg:h-80">
      <div data-hero-media className="absolute inset-0 -z-10">
        <Image src={banner} alt="" fill preload sizes="100vw" className="object-cover" />
        {overlay && <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(11_42_91/0.55),rgb(11_42_91/0.72))]" />}
      </div>
      <div className="px-4">
        <p data-hero-fade className="text-[11px]/4 font-medium tracking-[0.25em] text-white/85 uppercase">
          {eyebrow}
        </p>
        <SplitHeading as="h1" trigger="load" delay={0.15} className="mt-3 text-3xl/[1.15] font-semibold uppercase sm:text-4xl lg:text-[44px]/[1.2]">
          {title}
        </SplitHeading>
        <Breadcrumbs
          items={breadcrumbs}
          tone="light"
          className="mt-3 flex justify-center text-xs/4 [&_ol]:justify-center"
        />
      </div>
    </HeroMotion>
  );
}
