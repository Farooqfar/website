import type { Metadata } from "next";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import EnquiryForm from "@/components/content/EnquiryForm";
import Reveal from "@/components/motion/Reveal";
import Icon from "@/components/ui/Icon";
import { exhibitions } from "@/config/exhibitions";

export const metadata: Metadata = {
  title: "Exhibitions",
  description: "Trade shows and events where you can meet the A&N Trimmings team, see the YKK, Coats and VELCRO® Brand ranges and talk through your specification.",
  alternates: { canonical: "/exhibitions" },
};

// The shows come from config/exhibitions.ts. Until the client adds them the
// page says the dates are being confirmed; the form works either way.
export default function ExhibitionsPage() {
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="Meet the team"
        title="Exhibitions"
        banner="/images/home/sector-canvas-events.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Exhibitions" }]}
      />

      <section aria-labelledby="shows-title" className="mx-auto max-w-site px-4 py-16 md:px-8 lg:py-24 xl:px-gutter">
        <SectionHeading
          id="shows-title"
          eyebrow="Trade shows"
          title="Where to find us"
          titleSize="lg"
          aside="Bring your samples and colour cards. We'll talk through zips, threads and fastenings for your next range."
          asideStyle="plain"
        />

        {exhibitions.length > 0 ? (
          <Reveal as="ul" className="mt-10 grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3" stagger={0.08} y={16}>
            {exhibitions.map((show) => (
              <li key={`${show.name}-${show.dates}`} data-reveal className="flex flex-col bg-[#f5f7fa] p-7">
                <p className="text-[13px]/5 font-semibold text-navy">{show.dates}</p>
                <h3 className="mt-3 text-xl/7 font-normal text-navy">{show.name}</h3>
                <p className="mt-2 flex items-start gap-2 text-sm/6 text-body">
                  <Icon name="mapPoint" size={16} className="mt-1 shrink-0 text-muted" />
                  {show.venue}
                  {show.stand ? `, ${show.stand}` : ""}
                </p>
                {show.href && (
                  <a href={show.href} target="_blank" rel="noopener noreferrer" className="group mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-navy">
                    Show website
                    <Icon name="arrowRight" size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </a>
                )}
              </li>
            ))}
          </Reveal>
        ) : (
          <div className="mt-10 flex flex-col gap-5 bg-[#f5f7fa] p-7 sm:flex-row sm:items-center sm:p-9">
            <span className="grid size-12 shrink-0 place-items-center bg-navy text-white">
              <Icon name="calendar" size={22} />
            </span>
            <div>
              <h3 className="text-xl/7 font-normal text-navy">Next season&apos;s show dates are being confirmed</h3>
              <p className="mt-1.5 text-sm/6 font-light text-body">
                They&apos;ll be listed here as soon as they&apos;re booked. Use the form below and we&apos;ll tell you where to find us, or arrange a call.
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="bg-[#f2f4f7] py-16 lg:py-24">
        <div className="mx-auto grid max-w-site gap-12 px-4 md:px-8 lg:grid-cols-[1fr_1.3fr] lg:gap-20 xl:px-gutter">
          <SectionHeading id="meet-title" eyebrow="Arrange a meeting" title="Meet us at a show or on a call" titleSize="md" />
          <div className="bg-white p-6 shadow-[0_24px_48px_-36px_rgb(11_42_91/0.4)] sm:p-10">
            <EnquiryForm
              topic="general"
              extra={[{ name: "meeting", label: "How would you like to meet?", type: "select", options: ["At a trade show", "A video call", "Not sure yet"] }]}
              messageLabel="What would you like to talk about?"
              messagePlaceholder="The products you make, the ranges you'd like to see and any dates that suit you."
              submitLabel="Ask to meet us"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
