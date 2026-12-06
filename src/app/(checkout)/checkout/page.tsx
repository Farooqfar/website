import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutForm, { type CheckoutCustomer } from "@/components/checkout/CheckoutForm";
import { CheckoutSteps } from "@/components/checkout/CheckoutChrome";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { currentCustomer } from "@/lib/server/auth";
import { readSession } from "@/lib/server/session";
import { readStore } from "@/lib/server/store";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

function CheckoutSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] xl:gap-16">
      <div className="space-y-6">
        <div className="h-40 animate-pulse bg-[#f2f4f7]" />
        <div className="h-96 animate-pulse bg-[#f2f4f7]" />
      </div>
      <div className="h-96 animate-pulse bg-[#f2f4f7]" />
    </div>
  );
}

function EmptyCheckout() {
  return (
    <div className="mt-10 border border-[#e2e6ec] px-6 py-16 text-center">
      <h2 className="text-2xl/8 font-light text-navy">Your basket is empty</h2>
      <p className="mt-2 text-sm/6 text-muted">Add zips, threads or fasteners to your basket, then come back to check out.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button href="/products" size="md">
          Browse products
        </Button>
        <Button href="/trade/quick-order" variant="outline" size="md">
          Trade quick order
        </Button>
      </div>
    </div>
  );
}

// The basket and session are per browser, so all of this renders at request
// time inside Suspense; the steps above it are part of the static shell
async function CheckoutLoader() {
  const session = await readSession();
  if (!session || session.basket.length === 0) return <EmptyCheckout />;
  const customer = await currentCustomer();
  const { settings } = await readStore();
  const slim: CheckoutCustomer = customer
    ? {
        name: customer.name,
        email: customer.email,
        company: customer.company,
        type: customer.type,
        status: customer.status,
        terms: customer.terms,
        addresses: customer.addresses,
      }
    : null;
  return <CheckoutForm customer={slim} dispatchCutOff={settings.dispatchCutOff} />;
}

export default function CheckoutPage() {
  return (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      <Container className="pt-8 pb-20 lg:pt-10 lg:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h1 className="text-[28px]/[1.2] font-light text-navy sm:text-[32px]/[1.2]">Checkout</h1>
          <CheckoutSteps current={1} />
        </div>
        <Suspense fallback={<CheckoutSkeleton />}>
          <CheckoutLoader />
        </Suspense>
      </Container>
    </main>
  );
}
