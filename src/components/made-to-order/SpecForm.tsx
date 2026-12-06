"use client";

import { useSearchParams } from "next/navigation";
import EnquiryForm, { type ExtraField } from "@/components/content/EnquiryForm";

type Props = {
  products: { slug: string; name: string }[];
  fallbackProduct: string;
  fields: ExtraField[];
  messagePlaceholder: string;
};

// The specification form on a made-to-order page. Arriving from a product
// page (?product=slug) fills in that product's name. Render it inside
// <Suspense>: it reads the URL.
export default function SpecForm({ products, fallbackProduct, fields, messagePlaceholder }: Props) {
  const slug = useSearchParams().get("product");
  const product = products.find((p) => p.slug === slug)?.name ?? fallbackProduct;
  return (
    <EnquiryForm
      key={product}
      topic="made-to-order"
      product={product}
      extra={fields}
      messageLabel="Anything else we should know"
      messagePlaceholder={messagePlaceholder}
      submitLabel="Send specification"
    />
  );
}
