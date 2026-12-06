import type { Metadata } from "next";
import { Suspense } from "react";
import Button from "@/components/ui/Button";
import OrdersTable from "@/components/portal/OrdersTable";
import { EmptyState, PortalHeader, PortalSkeleton } from "@/components/portal/PortalUI";
import { requireCustomerPage } from "@/lib/server/auth";
import { ordersFor } from "@/lib/server/portal";

export const metadata: Metadata = { title: "Orders" };

async function Orders() {
  const customer = await requireCustomerPage("/account/orders");
  const orders = await ordersFor(customer);
  return (
    <>
      <PortalHeader title="Orders" text="Every order with its invoice and tracking. Reorder any of them in one click." />
      <div className="mt-6">
        {orders.length === 0 ? (
          <EmptyState icon="bag" title="No orders yet" text="Orders you place will show here." action={<Button href="/products" size="md">Start shopping</Button>} />
        ) : (
          <OrdersTable
            basePath="/account/orders"
            orders={orders.map((o) => ({ id: o.id, createdAt: o.createdAt, poNumber: o.poNumber, items: o.lines.length, total: o.total, status: o.status }))}
          />
        )}
      </div>
    </>
  );
}

export default function AccountOrdersPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Orders />
    </Suspense>
  );
}
