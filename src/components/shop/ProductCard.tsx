"use client";

import Image from "next/image";
import Link from "next/link";
import GlareHover from "@/components/reactbits/GlareHover";
import { useSession } from "@/hooks/useShop";
import { discounted, withVat } from "@/lib/catalog/pricing";
import type { ProductSummary } from "@/lib/catalog/types";
import { formatPrice, perUnit } from "@/lib/format";

type ProductCardProps = {
  product: ProductSummary;
  // "list": product list design (name, then price)
  // "pairs": "Pairs well with" design (brand, name, price per unit)
  variant?: "list" | "pairs";
  sizes?: string;
  className?: string;
};

// Product card. On hover the photo zooms slightly inside its frame and a
// glare sweeps across it (React Bits GlareHover).
export default function ProductCard({
  product,
  variant = "list",
  sizes = "(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 90vw",
  className = "",
}: ProductCardProps) {
  const { data } = useSession();
  const inc = data?.preferences.vat === "inc";
  // Approved trade accounts see their price list
  const base = discounted(product.price, data?.account?.discount);
  const price = inc ? withVat(base) : base;

  return (
    <article className={`group ${className}`}>
      <Link href={`/products/${product.slug}`} className="block">
        <GlareHover
          width="100%"
          borderRadius="0"
          glareOpacity={0.35}
          glareAngle={-35}
          glareSize={220}
          className="block! aspect-[3/4] w-full border-0! bg-[#f5f5f7]"
        >
          <Image
            src={product.image.src}
            alt={product.image.alt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </GlareHover>
        {variant === "pairs" && <p className="mt-3 text-xs/4 text-gray-500">{product.brand}</p>}
        <h3
          className={`text-sm/5 text-black decoration-1 underline-offset-4 group-hover:underline ${
            variant === "pairs" ? "mt-1" : "mt-4"
          }`}
        >
          {product.name}
        </h3>
        <p className={`text-[13px]/5 font-bold text-black ${variant === "pairs" ? "mt-1.5" : "mt-2"}`}>
          {formatPrice(price)}
          {variant === "pairs" && ` ${perUnit(product.unit)}`}
          {inc && <span className="ml-1 text-xs font-normal text-gray-500">inc. VAT</span>}
        </p>
      </Link>
    </article>
  );
}
