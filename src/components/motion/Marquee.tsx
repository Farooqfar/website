import type { CSSProperties, ReactNode } from "react";

type MarqueeProps = {
  children: ReactNode;
  direction?: "left" | "right";
  // Seconds for one full loop: bigger is slower
  duration?: number;
  label?: string;
  className?: string;
  fade?: boolean;
};

// A row that slides sideways forever. The items are rendered twice and the
// track moves by half its width, so the loop has no jump. Give each item its
// own right padding (not a gap on the row) so the join is spaced the same.
// Hovering or focusing pauses it; with reduced motion it stands still and
// scrolls by hand. The copy is hidden from screen readers and keyboard.
export default function Marquee({ children, direction = "left", duration = 60, label, className = "", fade = true }: MarqueeProps) {
  return (
    <div
      data-marquee
      role={label ? "region" : undefined}
      aria-label={label}
      className={`relative overflow-hidden motion-reduce:overflow-x-auto ${
        fade ? "[mask-image:linear-gradient(to_right,transparent,#000_7%,#000_93%,transparent)]" : ""
      } ${className}`}
    >
      <div className="marquee-track" data-direction={direction} style={{ "--marquee-duration": `${duration}s` } as CSSProperties}>
        <div className="flex shrink-0">{children}</div>
        <div className="flex shrink-0" aria-hidden="true" inert>
          {children}
        </div>
      </div>
    </div>
  );
}
