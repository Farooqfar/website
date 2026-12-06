import type { ReactNode } from "react";
import PageHero from "@/components/shop/PageHero";

export type PlainSection = { title: string; body: ReactNode };

// A simple reading page (privacy, terms): the banner, then titled
// sections in one readable column.
export default function PlainPage({
  title,
  eyebrow,
  intro,
  sections,
  footer,
}: {
  title: string;
  eyebrow: string;
  intro: string;
  sections: PlainSection[];
  footer?: ReactNode;
}) {
  return (
    <main id="main" className="flex-1">
      <PageHero eyebrow={eyebrow} title={title} banner="/images/home/hero-denim.webp" overlay breadcrumbs={[{ label: "Home", href: "/" }, { label: title }]} />
      <article className="mx-auto max-w-[760px] px-4 py-16 md:px-8 lg:py-24">
        <p className="text-xl/8 font-light text-navy">{intro}</p>
        {sections.map((s) => (
          <section key={s.title} className="mt-12">
            <h2 className="text-2xl/8 font-light text-navy">{s.title}</h2>
            <div className="mt-4 space-y-4 text-base/7 font-light text-body [&_a]:font-medium [&_a]:text-navy [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
              {s.body}
            </div>
          </section>
        ))}
        {footer && <div className="mt-14">{footer}</div>}
      </article>
    </main>
  );
}
