"use client";

import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useCompare, useSession } from "@/hooks/useShop";
import { formatPrice, perUnit } from "@/lib/format";

// Side-by-side comparison of the products in the compare tray. Not in the
// approved designs yet, so it stays a plain table.
export default function CompareView() {
  const { data, isPending } = useSession();
  const compare = useCompare();

  if (isPending) return <div aria-hidden="true" className="h-80 animate-pulse bg-gray-100" />;
  const items = data?.compare ?? [];

  if (items.length === 0) {
    return (
      <div className="border border-gray-200 px-6 py-16 text-center">
        <p className="text-base font-semibold text-black">Nothing to compare yet</p>
        <p className="mt-2 text-sm text-gray-600">Use “Compare” on a product page to add up to four products.</p>
        <Button href="/products" size="md" className="mt-6">
          Browse products
        </Button>
      </div>
    );
  }

  const rows: { label: string; value: (p: (typeof items)[number]) => string }[] = [
    { label: "Brand", value: (p) => p.brand },
    { label: "Price", value: (p) => `${formatPrice(p.price)} ${perUnit(p.unit)}` },
    { label: "Best volume price", value: (p) => `${formatPrice(p.fromPrice)} ${perUnit(p.unit)}` },
    { label: "Availability", value: (p) => (p.madeToOrder ? "Made to order" : "In stock") },
  ];

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <caption className="sr-only">Product comparison</caption>
        <thead>
          <tr>
            <td className="w-44" />
            {items.map((p) => (
              <th key={p.slug} scope="col" className="px-4 pb-6 align-top font-normal">
                <div className="relative aspect-[3/4] w-full max-w-48 bg-[#f5f5f7]">
                  <Image src={p.image.src} alt="" fill sizes="200px" className="object-cover" />
                </div>
                <Link href={`/products/${p.slug}`} className="mt-3 block font-semibold text-black hover:underline">
                  {p.name}
                </Link>
                <button
                  type="button"
                  onClick={() => compare.mutate({ action: "remove", slug: p.slug })}
                  className="mt-2 inline-flex items-center gap-1 text-xs text-gray-600 hover:text-black"
                >
                  <Icon name="close" size={14} />
                  Remove
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-gray-200">
              <th scope="row" className="py-3 pr-4 font-medium text-black">
                {row.label}
              </th>
              {items.map((p) => (
                <td key={p.slug} className="px-4 py-3 text-gray-700 tabular-nums">
                  {row.value(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
