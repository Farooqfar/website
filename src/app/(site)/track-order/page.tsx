import type { Metadata } from "next";
import { Suspense } from "react";
import TrackOrderForm from "@/components/checkout/TrackOrderForm";
import PageHero from "@/components/shop/PageHero";

export const metadata: Metadata = {
  title: "Track an order",
  description: "Check where your A&N Trimmings order is with your order number and email.",
  alternates: { canonical: "/track-order" },
};

export default function TrackOrderPage() {
  return (
    <main id="main" className="flex-1">
      <PageHero
        eyebrow="Order status"
        title="Track an order"
        banner="/images/home/hero-denim.webp"
        overlay
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Track an order" }]}
      />
      <section className="mx-auto max-w-site px-4 py-14 md:px-8 lg:py-20 xl:px-gutter">
        <div className="mb-8 max-w-xl">
          <h2 className="text-2xl/8 font-light text-navy">Where&apos;s my order?</h2>
          <p className="mt-2 text-sm/6 text-muted">
            Enter the order number from your confirmation (it starts with AN-) and the email you checked out with.
          </p>
        </div>
        {/* Reads ?order= from the confirmation page's link */}
        <Suspense fallback={<div aria-hidden="true" className="h-80 animate-pulse bg-[#f2f4f7]" />}>
          <TrackOrderForm />
        </Suspense>
      </section>
    </main>
  );
}
