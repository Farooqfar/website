import Image from "next/image";
import Link from "next/link";
import { madeToOrderProducts, madeToOrderSteps, type MadeToOrderSlug } from "@/config/made-to-order";
import Reveal from "@/components/motion/Reveal";

// Bar under the hero that moves between the four made-to-order pages. On
// small screens it scrolls sideways.
export function MadeToOrderSwitcher({ current }: { current?: MadeToOrderSlug }) {
  return (
    <nav aria-label="Made-to-order products" className="border-b border-[#e2e6ec] bg-white">
      <ul className="mx-auto flex max-w-site snap-x gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:px-8 xl:px-gutter">
        {madeToOrderProducts.map((p) => {
          const on = p.slug === current;
          return (
            <li key={p.slug} className="shrink-0 snap-start">
              <Link
                href={`/made-to-order/${p.slug}`}
                aria-current={on ? "page" : undefined}
                className={`group relative flex h-18 items-center gap-3 px-4 text-sm transition-colors duration-200 after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:origin-left after:bg-navy after:transition-transform after:duration-300 ${
                  on ? "font-semibold text-navy after:scale-x-100" : "text-body after:scale-x-0 hover:text-navy hover:after:scale-x-100"
                }`}
              >
                <Image
                  src={p.art}
                  alt=""
                  width={p.artWidth}
                  height={180}
                  className="h-9 w-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-6"
                />
                {p.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// The four steps from product to delivery. "row" sits in a full band; "list"
// stacks them beside the specification form.
export function MadeToOrderSteps({ layout = "row" }: { layout?: "row" | "list" }) {
  if (layout === "list") {
    return (
      <Reveal as="ol" className="mt-8 border-t border-[#d5dbe4]" stagger={0.08} y={14}>
        {madeToOrderSteps.map((step, i) => (
          <li key={step.title} data-reveal className="grid grid-cols-[48px_1fr] gap-x-4 border-b border-[#d5dbe4] py-5">
            <span className="text-[28px]/[1] font-light tracking-[-0.03em] text-[#9fb0c7] tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="text-base/6 font-medium text-navy">{step.title}</h3>
              <p className="mt-1 text-sm/6 font-light text-body">{step.text}</p>
            </div>
          </li>
        ))}
      </Reveal>
    );
  }
  return (
    <Reveal as="ol" className="mt-12 grid gap-px bg-[#dde3eb] sm:grid-cols-2 lg:grid-cols-4" stagger={0.1}>
      {madeToOrderSteps.map((step, i) => (
        <li key={step.title} data-reveal className="group bg-[#f2f4f7] p-8 transition-colors duration-300 hover:bg-white">
          <span className="text-[56px]/[1] font-light tracking-[-0.04em] text-[#c3cedd] tabular-nums transition-colors duration-300 group-hover:text-navy">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-6 text-lg/6 font-normal text-navy">{step.title}</h3>
          <p className="mt-3 text-sm/6 font-light text-body">{step.text}</p>
        </li>
      ))}
    </Reveal>
  );
}

// "2–4 weeks", or "With your quote" when the range has no made-to-order lead time
export function leadTimeLabel(weeks: [number, number] | null) {
  if (!weeks) return "With your quote";
  const [a, b] = weeks;
  return a === b ? `${a} weeks` : `${a}–${b} weeks`;
}
