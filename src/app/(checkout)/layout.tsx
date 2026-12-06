import { CheckoutFooter, CheckoutHeader } from "@/components/checkout/CheckoutChrome";
import MaintenancePage from "@/components/layout/MaintenancePage";
import { getSiteStatus } from "@/lib/content/service";

// Checkout and its confirmation sit outside the (site) group: a focused
// header and footer instead of the shop's menu, search and offers bar.
export default async function CheckoutLayout({ children }: LayoutProps<"/">) {
  const status = await getSiteStatus();
  if (status.maintenance) return <MaintenancePage status={status} />;
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <CheckoutHeader />
      {children}
      <CheckoutFooter />
    </div>
  );
}
