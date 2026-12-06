import type { ReactNode } from "react";
import SplitHeading from "@/components/motion/SplitHeading";

type SectionHeadingProps = {
  id?: string;
  eyebrow?: string;
  // "caps": SHOP BY INDUSTRY (bold, widely tracked). "plain": Shop by
  // Product (mixed case). "caps-light": BEST SELLERS (regular weight).
  eyebrowStyle?: "caps" | "plain" | "caps-light";
  title: string;
  // Light (300) for most headings, regular (400) for Explore our Products/Range
  titleWeight?: "light" | "regular";
  titleSize?: "md" | "lg";
  aside?: ReactNode;
  // "caps": small tracked uppercase line on the right. "plain": sentence case.
  asideStyle?: "caps" | "plain";
  divider?: boolean;
  className?: string;
};

const eyebrowClass = {
  caps: "text-[13px]/5 font-bold tracking-[0.25em] uppercase text-[#0b2d5b]",
  "caps-light": "text-sm/4 font-normal tracking-[0.2em] uppercase text-[#152640]",
  plain: "text-[13px]/[18px] font-semibold tracking-[0.12em] text-navy",
};

// Heading row used by the homepage sections: eyebrow and title on the left,
// a short line on the right, and an optional rule underneath. The title
// rises in word by word as it scrolls into view.
export default function SectionHeading({
  id,
  eyebrow,
  eyebrowStyle = "caps",
  title,
  titleWeight = "light",
  titleSize = "md",
  aside,
  asideStyle = "caps",
  divider = false,
  className = "",
}: SectionHeadingProps) {
  const size = titleSize === "lg" ? "text-[34px]/[1.15] sm:text-[44px]/[1.2] lg:text-[48px]/[60px]" : "text-[32px]/[1.15] sm:text-[38px]/[1.2] lg:text-[40px]/[48px]";
  return (
    <div className={className}>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
        <div>
          {eyebrow && <p className={eyebrowClass[eyebrowStyle]}>{eyebrow}</p>}
          <SplitHeading
            as="h2"
            id={id}
            className={`${eyebrow ? "mt-3" : ""} ${size} ${titleWeight === "light" ? "font-light" : "font-normal"} text-navy`}
          >
            {title}
          </SplitHeading>
        </div>
        {aside && (
          <p
            className={
              asideStyle === "caps"
                ? "max-w-[320px] text-[13px]/5 tracking-[0.08em] text-[#64748b] uppercase md:text-right"
                : "max-w-[420px] text-[15px]/6 text-[#687282] md:pb-1"
            }
          >
            {aside}
          </p>
        )}
      </div>
      {divider && <hr className="mt-8 border-[#e2e6ec] lg:mt-10" />}
    </div>
  );
}
