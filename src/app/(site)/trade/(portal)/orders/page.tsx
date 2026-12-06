import type { Metadata } from "next";
import { Suspense } from "react";
import OrdersTable from "@/components/portal/OrdersTable";
import { EmptyState, PortalHeader, PortalSkeleton } from "@/components/portal/PortalUI";
import Button from "@/components/ui/Button";
import { requireTradePage } from "@/lib/server/auth";
import { ordersFor } from "@/lib/server/portal";

export const metadata: Metadata = { title: "Orders" };

async function Orders() {
  const customer = await requireTradePage("/trade/orders");
  const orders = await ordersFor(customer);
  return (
    <>
      <PortalHeader title="Orders" text="Every order placed on your trade account, with its invoice and tracking." />
      <div className="mt-6">
        {orders.length === 0 ? (
          <EmptyState icon="box" title="No orders yet" text="Orders you place will show here." action={<Button href="/trade/quick-order" size="md">Start a quick order</Button>} />
        ) : (
          <OrdersTable
            basePath="/trade/orders"
            showPo
            orders={orders.map((o) => ({ id: o.id, createdAt: o.createdAt, poNumber: o.poNumber, items: o.lines.length, total: o.total, status: o.status }))}
          />
        )}
      </div>
    </>
  );
}

export default function TradeOrdersPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Orders />
    </Suspense>
  );
}
