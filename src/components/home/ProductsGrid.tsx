import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/home/SectionHeading";
import { productsSection } from "@/config/home";

// "Explore our Products": eight dark navy cards with the 3D illustrations
// from the design. On hover the card lifts, the illustration floats up off
// its shadow and a soft sheen crosses the card.
export default function ProductsGrid() {
  return (
    <section aria-labelledby="products-title" className="mx-auto max-w-site px-4 pb-20 md:px-8 lg:pb-32 xl:px-gutter">
      <SectionHeading
        id="products-title"
        eyebrow={productsSection.eyebrow}
        eyebrowStyle="plain"
        title={productsSection.title}
        titleWeight="regular"
        aside={productsSection.intro}
        asideStyle="plain"
        className="[&_p:last-child]:max-w-[190px]"
      />
      <Reveal as="ul" className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:mt-14 lg:grid-cols-4" stagger={0.07}>
        {productsSection.items.map((item) => (
          <li key={item.name} data-reveal>
            <ProductTile {...item} />
          </li>
        ))}
      </Reveal>
    </section>
  );
}

function ProductTile({ name, link, href, art, w }: (typeof productsSection.items)[number]) {
  return (
    <article className="group relative h-full overflow-hidden bg-[#0c1e36] p-4 shadow-[0_22px_30px_-18px_rgb(12_30_54/0.55)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-[0_34px_44px_-20px_rgb(12_30_54/0.6)] sm:p-7">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent_35%,rgb(255_255_255/0.07)_50%,transparent_65%)] transition-transform duration-[1100ms] ease-out group-hover:translate-x-full"
      />
      <div className="relative flex h-32 items-end justify-center sm:h-48">
        <span
          aria-hidden="true"
          className="absolute bottom-1 h-3.5 w-[58%] rounded-[50%] bg-black/70 blur-[7px] transition-[transform,opacity] duration-500 ease-out group-hover:scale-x-75 group-hover:opacity-60"
        />
        <Image
          src={`/images/home/illustrations/${art}.svg`}
          alt=""
          width={w}
          height={176}
          className="relative h-[110px] w-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 sm:h-[176px]"
        />
      </div>
      <div className="mt-4 border-t border-dashed border-white/15 pt-4">
        <h3 className="min-h-10 text-[15px]/5 font-normal text-white sm:min-h-12 sm:text-lg/6">
          <Link href={href} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        <p className="mt-3 inline-flex items-center gap-2 text-xs/5 text-[#8fa6c6] transition-colors duration-300 group-hover:text-white sm:text-[13px]/5">
          {link}
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </p>
      </div>
    </article>
  );
}
