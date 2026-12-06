import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BulkOrderBand from "@/components/product/BulkOrderBand";
import BuyBox from "@/components/product/BuyBox";
import PairsWellWith from "@/components/product/PairsWellWith";
import ProductGallery from "@/components/product/ProductGallery";
import ProductPageSkeleton from "@/components/product/ProductPageSkeleton";
import ProductTabs from "@/components/product/ProductTabs";
import ReviewsSection from "@/components/product/ReviewsSection";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Container from "@/components/ui/Container";
import { siteConfig } from "@/config/site";
import { getProduct, getProductParams, getProductSummaries } from "@/lib/catalog/service";

// Product page (approved design "Product Page"). Prerendered for every
// product. The product is read from `params` inside <Suspense>, so client
// navigations show the page skeleton straight away while it streams in. The
// AI assistant panel and chat button from the design arrive with the AI
// phase (weeks 10–13).

type Params = PageProps<"/products/[slug]">["params"];

export async function generateStaticParams() {
  return getProductParams();
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.seoTitle ? { absolute: product.seoTitle } : product.name,
    description: product.seoDescription ?? product.description[0]?.slice(0, 160),
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { images: [{ url: product.image.src, alt: product.image.alt }] },
  };
}

function ReviewsFallback() {
  return (
    <div aria-hidden="true" className="border-t border-gray-200 pt-10">
      <div className="h-7 w-48 animate-pulse bg-gray-100" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[368px_1fr]">
        <div className="h-48 animate-pulse bg-gray-100" />
        <div className="h-72 animate-pulse bg-gray-100" />
      </div>
    </div>
  );
}

async function ProductDetail({ params }: { params: Params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const related = await getProductSummaries(product.related);

  // Structured data for search engines. Ratings are left out until the
  // reviews come from real verified orders.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    image: new URL(product.image.src, siteConfig.url).toString(),
    description: product.description[0],
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "GBP",
      lowPrice: product.fromPrice,
      highPrice: product.price,
      offerCount: product.tiers.length,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Breadcrumbs items={[...product.breadcrumb, { label: product.name }]} className="text-sm" />

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,764fr)_minmax(0,532fr)] lg:gap-12">
        <ProductGallery images={product.images} colourLabel={product.colourLabel} madeToOrder={product.madeToOrder} />
        <BuyBox product={product} />
      </div>

      <ProductTabs product={product} />

      <Suspense fallback={<ReviewsFallback />}>
        <ReviewsSection product={product} />
      </Suspense>

      <BulkOrderBand product={product} />

      {related.length > 0 && <PairsWellWith products={related} />}
    </>
  );
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Container className="pt-6 pb-16 lg:pt-8 lg:pb-24">
        <Suspense fallback={<ProductPageSkeleton />}>
          <ProductDetail params={params} />
        </Suspense>
      </Container>
    </main>
  );
}
