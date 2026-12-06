import type { SVGProps } from "react";
import { iconData, type IconName } from "@/components/ui/icon-data";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  name: IconName;
  size?: number;
  // Give a label only when the icon carries meaning on its own (no visible
  // text next to it). Otherwise it's hidden from screen readers.
  label?: string;
};

// Solar line icons (the set the admin design uses). They draw with
// currentColor, so they follow the text colour of their parent.
export default function Icon({ name, size = 20, label, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: iconData[name] }}
      {...props}
    />
  );
}
