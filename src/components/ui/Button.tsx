import Image from "next/image";
import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

// Buttons from the approved designs: square corners, Montserrat SemiBold.
//   primary:   navy fill, white text (e.g. "Request a Quote")
//   secondary: white fill, navy border and text (e.g. "View Products")
//   outline:   white fill, grey border, black text (small actions on the
//              product page: "Request a quote", "Write a review")
// Sizes: lg 52px (homepage, buy box), md 44px, sm 36px.
// The press animation comes from PressFeedback (one listener for the site).
type Variant = "primary" | "secondary" | "outline";
type Size = "lg" | "md" | "sm";

const base =
  "relative inline-flex shrink-0 items-center justify-center gap-3 font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-200 disabled:opacity-50 aria-disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-navy text-white hover:bg-navy-hover hover:shadow-[0_6px_18px_-8px_rgb(11_42_91/0.6)]",
  secondary: "border border-navy bg-white text-navy hover:bg-surface",
  outline: "border border-gray-300 bg-white text-black hover:border-black",
};

const sizes: Record<Size, string> = {
  lg: "h-13 px-7.5 text-sm/[1.4]",
  md: "h-11 px-5 text-sm/[1.4]",
  sm: "h-9 px-3.5 text-[13px]/[1.4] gap-2",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  // Shows a spinner and blocks repeat clicks while a request runs
  loading?: boolean;
  // Shows the arrow from the design after the label (primary buttons only,
  // because the arrow file is white).
  arrow?: boolean;
  className?: string;
  children: ReactNode;
};

type ButtonAsLink = CommonProps & { href: string } & Omit<
    ComponentPropsWithoutRef<typeof Link>,
    keyof CommonProps | "href"
  >;

type ButtonAsButton = CommonProps & { href?: undefined } & Omit<
    ComponentPropsWithoutRef<"button">,
    keyof CommonProps
  >;

export type ButtonProps = ButtonAsLink | ButtonAsButton;

function classesFor(variant: Variant = "primary", size: Size = "lg", className = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

function Label({ children, variant = "primary", arrow, loading }: CommonProps) {
  return (
    <>
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
      {children}
      {arrow && variant === "primary" && (
        <Image src="/icons/arrow-right.svg" alt="" width={20} height={20} />
      )}
    </>
  );
}

export default function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, loading, arrow, className, children, ...linkProps } = props;
    return (
      <Link {...linkProps} className={classesFor(variant, size, className)}>
        <Label variant={variant} arrow={arrow} loading={loading}>
          {children}
        </Label>
      </Link>
    );
  }

  const { variant, size, loading, arrow, className, children, type = "button", disabled, ...buttonProps } =
    props;
  return (
    <button
      type={type}
      {...buttonProps}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : buttonProps.onClick}
      className={classesFor(variant, size, className)}
    >
      <Label variant={variant} arrow={arrow} loading={loading}>
        {children}
      </Label>
    </button>
  );
}
