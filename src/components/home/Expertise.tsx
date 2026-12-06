import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/home/SectionHeading";
import Button from "@/components/ui/Button";
import ServiceTiles from "@/components/home/ServiceTiles";
import { expertise } from "@/config/home";

// "Our Expertise": the six sectors A&N supplies, the customer logo service
// with its three supporting services, and the standards line.
export default function Expertise() {
  const { service } = expertise;
  return (
    <section aria-labelledby="expertise-title" className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
      <SectionHeading
        id="expertise-title"
        eyebrow={expertise.eyebrow}
        title={expertise.title}
        titleSize="lg"
        aside={expertise.aside}
      />

      <Reveal as="ul" className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-6" stagger={0.07}>
        {expertise.sectors.map((sector) => (
          <li key={sector.name} data-reveal>
            <figure className="group">
              <div className="relative aspect-[204/248] overflow-hidden bg-surface">
                <Image
                  src={sector.image}
                  alt={sector.alt}
                  fill
                  sizes="(min-width: 1024px) 204px, (min-width: 640px) 31vw, 46vw"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                />
              </div>
              <figcaption>
                <span className="mt-4 block text-base/[22px] text-[#0b2d5b]">{sector.name}</span>
                <span className="mt-1.5 block text-[13px]/5 text-[#64748b] sm:text-sm/5">{sector.text}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </Reveal>

      <div className="mt-20 grid items-center gap-10 lg:mt-24 lg:grid-cols-2 lg:gap-16">
        <Reveal className="group relative aspect-[640/420] overflow-hidden bg-surface">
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
          <h3 className="mt-4 text-[30px]/[1.2] font-light text-navy sm:text-[40px]/[44px]">{service.title}</h3>
          <p className="mt-4 max-w-[520px] text-base/6 font-light text-[#475569]">{service.text}</p>
          <ServiceTiles items={service.list} className="mt-10" />
          <Button href={service.link.href} arrow className="mt-10 w-full sm:w-auto">
            {service.link.label}
          </Button>
        </div>
      </div>

      <div className="mt-16 flex flex-col gap-3 sm:flex-row sm:gap-0 lg:mt-20">
        <p className="text-xs/[22px] font-bold tracking-[0.25em] text-[#0b2d5b] uppercase sm:w-[208px] sm:shrink-0">Standards</p>
        <p className="text-sm/[22px] text-[#475569]">{expertise.standards}</p>
      </div>
    </section>
  );
}
