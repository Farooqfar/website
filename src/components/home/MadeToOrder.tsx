import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/home/SectionHeading";
import Icon from "@/components/ui/Icon";
import { madeToOrder } from "@/config/home";

// "Made to order": four light panels with the product illustrations and a
// link into the made-to-order request form, preset to that product.
export default function MadeToOrder() {
  return (
    <section aria-labelledby="mto-title" className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
      <SectionHeading
        id="mto-title"
        title={madeToOrder.title}
        aside={madeToOrder.intro}
        asideStyle="plain"
        className="mt-24 lg:mt-28 [&_p]:max-w-none"
      />
      <Reveal as="ul" className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 lg:grid-cols-4" stagger={0.08}>
        {madeToOrder.items.map((item) => (
          <li key={item.name} data-reveal>
            <article className="group relative">
              <div className="relative flex h-44 items-center justify-center overflow-hidden bg-[#f2f4f7] transition-colors duration-500 group-hover:bg-[#e9edf3] sm:h-[300px]">
                <span
                  aria-hidden="true"
                  className="absolute top-[72%] h-3.5 w-[46%] rounded-[50%] bg-[#0c1e36]/20 blur-[6px] transition-transform duration-500 group-hover:scale-x-90"
                />
                <Image
                  src={`/images/home/illustrations/${item.art}.svg`}
                  alt=""
                  width={item.w}
                  height={180}
                  className="relative -mt-6 h-[110px] w-auto transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:-rotate-3 sm:h-[180px]"
                />
              </div>
              <h3 className="mt-5 text-base/6 text-[#0b2d5b] sm:text-lg/6">{item.name}</h3>
              <p className="mt-1.5 text-[13px]/5 text-[#64748b] sm:min-h-10 sm:text-sm/5">{item.text}</p>
              <Link
                href={item.href}
                className="mt-5 inline-flex items-center gap-2 text-[13px]/5 font-semibold text-[#0b2d5b] underline decoration-1 underline-offset-4 after:absolute after:inset-0 sm:text-sm/5"
              >
                {item.link}
                <Icon name="arrowRight" size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </article>
          </li>
        ))}
      </Reveal>
    </section>
  );
}
