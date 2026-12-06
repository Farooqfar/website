import Image from "next/image";
import Link from "next/link";
import GlareHover from "@/components/reactbits/GlareHover";
import Icon from "@/components/ui/Icon";
import type { Collection } from "@/lib/catalog/types";

// Card on the category page: photo, name, one-line description and
// "Explore Range ›".
export default function CollectionCard({ collection, eager = false }: { collection: Collection; eager?: boolean }) {
  const href = `/collections/${collection.categorySlug}/${collection.slug}`;
  return (
    <article className="group">
      <Link href={href} className="block">
        <GlareHover
          width="100%"
          borderRadius="0"
          glareOpacity={0.3}
          glareAngle={-35}
          glareSize={220}
          className="block! aspect-[3/4] w-full border-0! bg-[#f5f5f7]"
        >
          <Image
            src={collection.image.src}
            alt={collection.image.alt}
            fill
            loading={eager ? "eager" : "lazy"}
            sizes="(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 90vw"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </GlareHover>
        <h3 className="mt-4 text-sm/5 font-medium text-black">{collection.name}</h3>
        <p className="mt-1 text-xs/5 text-gray-600">{collection.description}</p>
        <span className="mt-2 inline-flex items-center gap-1 text-xs/5 font-semibold text-navy">
          Explore Range
          <Icon name="chevronRight" size={12} className="transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </Link>
    </article>
  );
}
