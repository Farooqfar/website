import type { ComponentPropsWithoutRef, ElementType } from "react";

type ContainerProps<T extends ElementType> = {
  as?: T;
} & ComponentPropsWithoutRef<T>;

// Page-width wrapper. The designs are 1440px wide with 48px edges, so content
// lines up with the header on every page. Edges shrink on smaller screens.
export default function Container<T extends ElementType = "div">({
  as,
  className = "",
  ...props
}: ContainerProps<T>) {
  const Tag = as ?? "div";
  return (
    <Tag
      className={`mx-auto w-full max-w-site px-4 md:px-8 xl:px-gutter ${className}`}
      {...props}
    />
  );
}
