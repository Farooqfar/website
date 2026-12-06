import type { ComponentPropsWithoutRef } from "react";
import Icon from "@/components/ui/Icon";

type SelectProps = ComponentPropsWithoutRef<"select"> & {
  // Text shown before the value inside the box, e.g. "Sort:"
  prefix?: string;
  // Room the prefix needs, so the value starts after it
  prefixWidth?: string;
  wrapperClassName?: string;
};

// Native select (best on phones and for screen readers) styled to the
// design: square box, grey border, chevron on the right.
export default function Select({
  prefix,
  prefixWidth = "2.25rem",
  wrapperClassName = "",
  className = "",
  style,
  children,
  ...props
}: SelectProps) {
  return (
    <span className={`relative inline-flex items-center ${wrapperClassName}`}>
      {prefix && (
        <span aria-hidden="true" className="pointer-events-none absolute left-3.5 text-gray-800">
          {prefix}
        </span>
      )}
      <select
        {...props}
        style={prefix ? { paddingLeft: `calc(0.875rem + ${prefixWidth})`, ...style } : style}
        className={`w-full appearance-none border border-gray-300 bg-white pr-9 pl-3.5 text-gray-800 transition-colors hover:border-gray-500 disabled:bg-gray-50 disabled:text-gray-400 ${className}`}
      >
        {children}
      </select>
      <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3 text-gray-600" />
    </span>
  );
}
