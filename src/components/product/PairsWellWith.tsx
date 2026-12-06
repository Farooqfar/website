import Reveal from "@/components/motion/Reveal";
import SplitHeading from "@/components/motion/SplitHeading";
import ProductCard from "@/components/shop/ProductCard";
import type { ProductSummary } from "@/lib/catalog/types";

// "Pairs well with" row from the product page design.
export default function PairsWellWith({ products }: { products: ProductSummary[] }) {
  return (
    <section aria-labelledby="pairs-heading" className="mt-16 lg:mt-20">
      <SplitHeading as="h2" id="pairs-heading" className="text-xl font-semibold text-black">
        Pairs well with
      </SplitHeading>
      <Reveal className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {products.map((p) => (
          <div key={p.slug} data-reveal>
            <ProductCard product={p} variant="pairs" sizes="(min-width: 1024px) 22vw, 45vw" />
          </div>
        ))}
      </Reveal>
    </section>
  );
}
