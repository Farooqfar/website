import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/shop/PageHero";
import FaqList from "@/components/content/FaqList";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import { getFaqs } from "@/lib/content/service";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers on YKK zips, Coats threads, VELCRO® Brand, ordering, delivery and trade accounts at A&N Trimmings.",
  alternates: { canonical: "/faqs" },
};

const anchor = (category: string) => category.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// Published questions from the admin (Content > FAQs), grouped by category.
// The list is cached and refreshes as soon as staff save a change.
export default async function FaqsPage() {
  const faqs = await getFaqs();
  const groups = [...new Set(faqs.map((f) => f.category))].map((category) => ({ category, items: faqs.filter((f) => f.category === category) }));

  return (
    <main id="main" className="flex-1">
      <PageHero eyebrow="Questions and answers" title="FAQs" banner="/images/home/news-faq.webp" overlay breadcrumbs={[{ label: "Home", href: "/" }, { label: "FAQs" }]} />

      <section className="mx-auto grid max-w-site gap-12 px-4 py-16 md:px-8 lg:grid-cols-[260px_1fr] lg:gap-20 lg:py-24 xl:px-gutter">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <h2 className="text-[30px]/[1.2] font-light text-navy">How can we help?</h2>
          <p className="mt-3 text-[15px]/7 font-light text-body">Zips, threads, hook and loop, ordering and trade accounts.</p>
          {groups.length > 1 && (
            <nav aria-label="FAQ topics" className="mt-8 border-t border-[#e2e6ec] pt-6">
              <ul className="space-y-3">
                {groups.map((g) => (
                  <li key={g.category}>
                    <a href={`#${anchor(g.category)}`} className="link-draw text-[15px] text-navy">
                      {g.category}
                    </a>
                    <span className="ml-2 text-xs text-muted tabular-nums">{g.items.length}</span>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>

        <div className="space-y-14">
          {groups.length ? (
            groups.map((g, i) => (
              <Reveal key={g.category}>
                <section id={anchor(g.category)} aria-labelledby={`${anchor(g.category)}-title`} className="scroll-mt-32">
                  <h2 id={`${anchor(g.category)}-title`} className="text-2xl/[1.25] font-light text-navy">
                    {g.category}
                  </h2>
                  <FaqList items={g.items} className="mt-5" openFirst={i === 0} />
                </section>
              </Reveal>
            ))
          ) : (
            <p className="text-[15px]/7 font-light text-body">Questions will appear here soon. Ask our team in the meantime.</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-6 bg-[#f1f5f9] px-6 py-8 sm:px-10">
            <div>
              <h2 className="text-xl/7 font-light text-navy">Didn&apos;t find your answer?</h2>
              <p className="mt-1 text-[15px]/7 font-light text-body">Our team replies within one working day.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/contact" size="md">
                Contact us
              </Button>
              <Link href="/guides" className="link-draw inline-flex items-center text-[15px] font-medium text-navy">
                Read the buying guides
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
