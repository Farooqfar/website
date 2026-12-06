import type { Metadata } from "next";
import PageHero from "@/components/shop/PageHero";
import SectionHeading from "@/components/home/SectionHeading";
import CtaBand from "@/components/content/CtaBand";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { getPublicSettings } from "@/lib/content/service";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Delivery and returns",
  description: "Delivery prices and times for the UK, the EU and worldwide, same-day dispatch on stock orders, and how to return an item to A&N Trimmings.",
  alternates: { canonical: "/delivery-and-returns" },
};

// Delivery zones, prices, times and free-delivery thresholds come from the
// admin (Shipping zones), and the dispatch cut-off from Settings, so this
// page changes when staff change them.
// PLACEHOLDER: the returns lines repeat the product page's "Delivery &
// returns" tab; the client should confirm the policy before launch.
export default async function DeliveryPage() {
  const { zones, dispatchCutOff, minOrderValue } = await getPublicSettings();

  const dispatch: { icon: IconName; title: string; text: string }[] = [
    { icon: "delivery", title: "Same-day dispatch", text: `Stock orders placed by ${dispatchCutOff} on a working day leave the same day.` },
    { icon: "scissors", title: "Made to order", text: "Items cut to length, colour matched or branded are dispatched in 3 to 4 weeks. Your quote shows the date." },
    { icon: "mapPoint", title: "Follow your order", text: "Track any order with its order number and the email address you used." },
  ];

  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="Help"
        title="Delivery and returns"
        banner="/images/home/story-sea.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Delivery and returns" }]}
      />

      <section aria-labelledby="dispatch-title" className="mx-auto max-w-site px-4 py-16 md:px-8 lg:py-24 xl:px-gutter">
        <SectionHeading id="dispatch-title" eyebrow="Dispatch" title="When your order leaves us" titleSize="lg" />
        <Reveal as="ul" className="mt-10 grid gap-8 sm:grid-cols-3" stagger={0.08} y={14}>
          {dispatch.map((d) => (
            <li key={d.title} data-reveal className="flex gap-4 sm:block">
              <span className="grid size-11 shrink-0 place-items-center bg-navy text-white">
                <Icon name={d.icon} size={20} />
              </span>
              <div>
                <h3 className="text-base/6 font-semibold text-navy sm:mt-5">{d.title}</h3>
                <p className="mt-1.5 text-sm/6 font-light text-body">{d.text}</p>
              </div>
            </li>
          ))}
        </Reveal>
      </section>

      <section aria-labelledby="rates-title" className="bg-[#f2f4f7] py-16 lg:py-24">
        <div className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
          <SectionHeading
            id="rates-title"
            eyebrow="Delivery"
            title="Prices and times"
            titleSize="md"
            aside={`Prices exclude VAT.${minOrderValue > 0 ? ` Trade orders start at ${formatPrice(minOrderValue)}.` : ""}`}
            asideStyle="plain"
          />
          <Reveal as="ul" className="mt-10 grid gap-4 sm:gap-5 lg:grid-cols-3" stagger={0.08} y={16}>
            {zones.map((zone) => (
              <li key={zone.id} data-reveal className="flex flex-col bg-white p-7">
                <h3 className="text-xl/7 font-normal text-navy">{zone.name}</h3>
                <p className="mt-1 text-sm/6 text-muted">{zone.countries}</p>
                <ul className="mt-6 flex-1 space-y-4">
                  {zone.rates.map((rate) => (
                    <li key={rate.id} className="flex items-start justify-between gap-4">
                      <span>
                        <span className="block text-[15px]/6 font-medium text-[#0b2d5b]">{rate.label}</span>
                        <span className="block text-[13px]/5 text-body">{rate.eta}</span>
                      </span>
                      <span className="shrink-0 pt-0.5 text-[15px]/6 font-semibold text-navy tabular-nums">{formatPrice(rate.price)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 bg-[#f5f7fa] px-4 py-3 text-[13px]/5 font-medium text-[#0b2d5b]">
                  {zone.freeOver !== null ? `Free standard delivery over ${formatPrice(zone.freeOver)}` : "Delivery is charged on every order"}
                </p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="returns-title" className="mx-auto grid max-w-site gap-10 px-4 py-16 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:py-24 xl:px-gutter">
        <SectionHeading id="returns-title" eyebrow="Returns" title="Sending something back" titleSize="md" />
        <div>
          <ul className="space-y-4">
            {[
              "Unused stock items can be returned within 30 days of delivery.",
              "Made-to-order items (cut to length, colour matched or branded) can't be returned unless they're faulty.",
              "To start a return, send us your order number and what you'd like to return. We reply within one working day.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-4">
                <span className="grid size-8 shrink-0 place-items-center bg-navy text-white">
                  <Icon name="check" size={16} />
                </span>
                <span className="pt-1 text-base/6 font-light text-body">{line}</span>
              </li>
            ))}
          </ul>
          <Button href="/contact?topic=order" arrow className="mt-10 w-full sm:w-auto">
            Start a return
          </Button>
        </div>
      </section>

      <CtaBand
        title="Where's my order?"
        text="Use your order number and email address to see where your parcel is."
        primary={{ label: "Track an order", href: "/track-order" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </main>
  );
}
