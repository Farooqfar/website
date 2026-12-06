import type { Metadata } from "next";
import BasketView from "@/components/shop/BasketView";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Container from "@/components/ui/Container";

export const metadata: Metadata = { title: "Basket", robots: { index: false } };

export default function BasketPage() {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Container className="pt-6 pb-20 lg:pt-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Basket" }]} className="text-sm" />
        <h1 className="mt-6 mb-8 text-[28px] font-semibold text-black">Your basket</h1>
        <BasketView />
      </Container>
    </main>
  );
}
