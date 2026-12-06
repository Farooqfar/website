import type { Metadata } from "next";
import CompareView from "@/components/shop/CompareView";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Container from "@/components/ui/Container";

export const metadata: Metadata = { title: "Compare products", robots: { index: false } };

export default function ComparePage() {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Container className="pt-6 pb-28 lg:pt-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Compare" }]} className="text-sm" />
        <h1 className="mt-6 mb-8 text-[28px] font-semibold text-black">Compare products</h1>
        <CompareView />
      </Container>
    </main>
  );
}
