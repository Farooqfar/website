import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckoutSteps } from "@/components/checkout/CheckoutChrome";
import Confirmation from "@/components/checkout/Confirmation";
import Container from "@/components/ui/Container";
import { dueDate } from "@/lib/server/portal";
import { readSession } from "@/lib/server/session";
import { readStore } from "@/lib/server/store";

// A private page for one order, rendered at request time
export const instant = false;

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false, follow: false } };

// Only the customer who placed the order, or the browser it was placed
// from, can see it. Anyone else gets "not found", not "forbidden", so order
// numbers can't be probed.
async function ConfirmationLoader({ params }: { params: PageProps<"/checkout/confirmation/[id]">["params"] }) {
  const { id } = await params;
  const session = await readSession();
  const { orders, settings } = await readStore();
  const order = orders.find((o) => o.id === id);
  const mine = !!order && ((!!order.customer.userId && order.customer.userId === session?.customerId) || !!session?.orders?.includes(order.id));
  if (!order || !mine) notFound();

  const signedIn = !!session?.customerId && order.customer.userId === session.customerId;
  const portal = order.customer.type === "trade" ? "/trade" : "/account";
  const links = signedIn
    ? {
        primary: { label: "View your order", href: `${portal}/orders/${order.id}` },
        secondary: { label: "Invoice", href: `/invoices/${order.id}` },
      }
    : {
        primary: { label: "Track your order", href: `/track-order?order=${order.id}` },
        register: `/account/register`,
      };

  return <Confirmation order={order} dispatchCutOff={settings.dispatchCutOff} due={dueDate(order)} links={links} />;
}

export default function ConfirmationPage({ params }: PageProps<"/checkout/confirmation/[id]">) {
  return (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      <Container className="pt-8 pb-20 lg:pt-10 lg:pb-28">
        <CheckoutSteps current={2} />
        <Suspense fallback={<div aria-hidden="true" className="mt-10 h-96 animate-pulse bg-[#f2f4f7]" />}>
          <ConfirmationLoader params={params} />
        </Suspense>
      </Container>
    </main>
  );
}
