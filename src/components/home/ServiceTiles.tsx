import Reveal from "@/components/motion/Reveal";
import MaskIcon from "@/components/ui/MaskIcon";

type Service = { name: string; text: string; icon: string };

// The services that come with logo development (colour matching, cut to
// order, global logistics): a square navy tile for each icon and no rules
// between them. Side by side from 640px, stacked with the tile on the left
// below that. Used on the homepage and the logo development page.
export default function ServiceTiles({ items, className = "" }: { items: readonly Service[]; className?: string }) {
  return (
    <Reveal as="ul" className={`grid gap-6 sm:grid-cols-3 sm:gap-8 ${className}`} stagger={0.08} y={14}>
      {items.map((s) => (
        <li key={s.name} data-reveal className="flex gap-4 sm:block">
          <span className="grid size-11 shrink-0 place-items-center bg-navy text-white">
            <MaskIcon src={s.icon} size={20} />
          </span>
          <div>
            <p className="text-[15px]/[22px] font-semibold text-[#0b2d5b] sm:mt-5">{s.name}</p>
            <p className="mt-1 text-sm/[22px] text-[#475569] sm:mt-1.5">{s.text}</p>
          </div>
        </li>
      ))}
    </Reveal>
  );
}
