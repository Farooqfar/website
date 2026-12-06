import QuoteButton from "@/components/product/QuoteButton";
import Button from "@/components/ui/Button";
import type { Product } from "@/lib/catalog/types";

// "Ordering in bulk?" band from the product page design.
export default function BulkOrderBand({ product }: { product: Pick<Product, "slug" | "name" | "unit" | "minOrder"> }) {
  return (
    <section
      aria-labelledby="bulk-heading"
      className="mt-12 flex flex-col gap-6 bg-gray-100 px-6 py-8 sm:px-10 sm:py-10 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <h2 id="bulk-heading" className="text-xl font-semibold text-black">
          Ordering in bulk?
        </h2>
        <p className="mt-1.5 text-sm text-gray-600">Get trade pricing, pay on account and downloadable PDF quotations.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button href="/trade-account" size="md">
          Apply for a trade account
        </Button>
        <QuoteButton product={product} variant="outline" size="md" className="border-white" />
      </div>
    </section>
  );
}
