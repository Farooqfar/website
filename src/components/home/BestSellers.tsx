import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/home/SectionHeading";
import Icon from "@/components/ui/Icon";
import { bestSellers } from "@/config/home";

// "Explore our Range": three best-selling zip ranges as product cards, then
// the assurance line and the technical catalogue link.
export default function BestSellers() {
  return (
    <section aria-labelledby="range-title" className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
      <SectionHeading
        id="range-title"
        eyebrow={bestSellers.eyebrow}
        eyebrowStyle="caps-light"
        title={bestSellers.title}
        titleWeight="regular"
        className="[&_h2]:text-[#152640]"
      />
      <Reveal as="ul" className="mt-10 grid gap-6 md:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-8" stagger={0.1}>
        {bestSellers.items.map((item, i) => (
          <li key={item.name} data-reveal className={i === 2 ? "md:col-span-2 lg:col-span-1" : ""}>
            <article className="group flex h-full flex-col border border-[#eef0f3] bg-white shadow-[0_1px_3px_rgb(21_38_64/0.05)] transition-shadow duration-500 hover:shadow-[0_24px_40px_-24px_rgb(21_38_64/0.35)]">
              <div className="relative aspect-[403/302] overflow-hidden bg-surface">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  fill
                  sizes="(min-width: 1024px) 404px, (min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="max-w-[200px] text-xl/[27px] font-bold text-[#152640]">{item.name}</h3>
                  <p className="shrink-0 bg-[#2f7ec4] px-3 py-1 text-xs/4 font-semibold text-white">{item.price}</p>
                </div>
                <p className="mt-1.5 text-[11px]/4 font-semibold tracking-[0.2em] text-[#8c96a6] uppercase">{item.series}</p>
                <p className="mt-3 line-clamp-2 text-sm/[21px] font-light text-[#64748b]">{item.text}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <li
                      key={tag}
                      className="border border-[#cccfd5] px-2.5 py-1 text-[11px]/4 font-semibold tracking-[0.06em] text-[#152640] uppercase"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
                <span aria-hidden="true" className="min-h-8 flex-1" />
                <Link
                  href={item.cta.href}
                  className="flex h-11 w-full items-center justify-center gap-2.5 bg-[#152640] text-[13px]/4 font-bold tracking-[0.12em] text-white uppercase transition-colors duration-300 hover:bg-navy"
                >
                  {item.cta.label}
                  <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                  <span className="sr-only">: {item.name}</span>
                </Link>
              </div>
            </article>
          </li>
        ))}
      </Reveal>

      <div className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]/5 text-[#64748b]">
          {bestSellers.assurances.map((a) => (
            <li key={a} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">✓</span>
              {a}
            </li>
          ))}
        </ul>
        <a
          href={bestSellers.catalogue.href}
          download={bestSellers.catalogue.download || undefined}
          className="link-draw inline-flex items-center gap-2 self-start text-xs/4 font-bold tracking-[0.06em] text-[#152640] uppercase sm:self-auto"
        >
          {bestSellers.catalogue.label}
          <Icon name={bestSellers.catalogue.download ? "download" : "arrowRight"} size={14} />
        </a>
      </div>
    </section>
  );
}
