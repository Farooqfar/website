import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import { siteConfig } from "@/config/site";

// Checkout keeps the shopper on the task: the logo, a reassurance line and
// a way back to the basket, without the shop menu, search or offers bar.

function Logo() {
  return (
    <Link href="/" aria-label={`${siteConfig.name} home`} className="relative block h-12 w-[77px] shrink-0 overflow-hidden">
      <Image
        src="/images/brand/an-logo.png"
        alt=""
        width={105}
        height={132}
        loading="eager"
        className="absolute -top-[30px] -left-[4.4px] h-[105.6px] w-[84px] max-w-none object-cover"
      />
    </Link>
  );
}

export function CheckoutHeader() {
  return (
    <header className="border-b border-[#e2e6ec] bg-white print:hidden">
      <Container className="flex h-18 items-center justify-between gap-4">
        <Logo />
        <p className="hidden items-center gap-2 text-sm font-medium text-navy sm:flex">
          <Icon name="lock" size={18} />
          Secure checkout
        </p>
        <Link
          href="/basket"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy transition-colors hover:text-navy-hover"
        >
          <Icon name="arrowLeft" size={16} />
          <span className="link-draw pb-0.5">Back to basket</span>
        </Link>
      </Container>
    </header>
  );
}

const steps = ["Basket", "Details and payment", "Confirmation"] as const;

// Where the shopper is: a real sequence, so it's numbered
export function CheckoutSteps({ current }: { current: 1 | 2 }) {
  return (
    <nav aria-label="Checkout progress" className="print:hidden">
      <ol className="flex items-center gap-2 text-[13px] sm:gap-3">
        {steps.map((label, i) => {
          const done = i < current;
          const here = i === current;
          return (
            <li key={label} className="flex items-center gap-2 sm:gap-3">
              {i > 0 && <span aria-hidden="true" className={`h-px w-5 sm:w-10 ${done || here ? "bg-navy" : "bg-[#d5dce6]"}`} />}
              <span className={`flex items-center gap-2 ${here ? "font-semibold text-navy" : done ? "text-navy" : "text-muted"}`} aria-current={here ? "step" : undefined}>
                <span
                  aria-hidden="true"
                  className={`grid size-6 place-items-center text-[11px] font-semibold tabular-nums ${
                    done ? "bg-navy text-white" : here ? "border border-navy text-navy" : "border border-[#d5dce6] text-muted"
                  }`}
                >
                  {done ? <Icon name="check" size={13} /> : i + 1}
                </span>
                {i === 0 && done ? (
                  <Link href="/basket" className="hover:underline">
                    {label}
                  </Link>
                ) : (
                  <span className={here ? "" : "hidden sm:inline"}>{label}</span>
                )}
                {done && <span className="sr-only">(done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function CheckoutFooter() {
  return (
    <footer className="mt-auto border-t border-[#e2e6ec] bg-[#fafbfc] print:hidden">
      <Container className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-xs/5 text-muted">
        <p>
          © {siteConfig.name}. Need help with your order? Email{" "}
          <a href={`mailto:${siteConfig.contact.email}`} className="font-medium text-navy hover:underline">
            {siteConfig.contact.email}
          </a>
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>
            <Link href="/delivery-and-returns" className="hover:text-navy hover:underline">
              Delivery and returns
            </Link>
          </li>
          <li>
            <Link href="/terms" className="hover:text-navy hover:underline">
              Terms of sale
            </Link>
          </li>
          <li>
            <Link href="/privacy" className="hover:text-navy hover:underline">
              Privacy
            </Link>
          </li>
        </ul>
      </Container>
    </footer>
  );
}
