import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import OrderDetail from "@/components/portal/OrderDetail";
import { PortalSkeleton } from "@/components/portal/PortalUI";
import { requireCustomerPage } from "@/lib/server/auth";
import { orderFor } from "@/lib/server/portal";

// A private, per-customer page: it renders at request time, so it opts out
// of the static-shell and instant-navigation checks (nothing here can be
// prerendered for an order id we don't know yet)
export const instant = false;

export const metadata: Metadata = { title: "Order" };

async function Order({ params }: { params: PageProps<"/account/orders/[id]">["params"] }) {
  const { id } = await params;
  const customer = await requireCustomerPage(`/account/orders/${id}`);
  const order = await orderFor(customer, id);
  if (!order) notFound();
  return <OrderDetail order={order} back={{ label: "All orders", href: "/account/orders" }} invoiceHref={`/invoices/${order.id}`} />;
}

export default function AccountOrderPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Order params={params} />
    </Suspense>
  );
}
