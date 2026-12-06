import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import CompareBar from "@/components/product/CompareBar";
import MaintenancePage from "@/components/layout/MaintenancePage";
import { getSiteStatus } from "@/lib/content/service";

// The storefront: header, footer and compare bar around every shop, account
// and trade page. The admin dashboard sits outside this group with its own
// shell. None of the chrome prints, so invoices print as clean documents.
// In maintenance mode (admin Settings) a holding page replaces the shop.
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const status = await getSiteStatus();
  if (status.maintenance) return <MaintenancePage status={status} />;
  return (
    <>
      <div className="contents print:hidden">
        <SiteHeader />
      </div>
      {children}
      <div className="contents print:hidden">
        <SiteFooter />
        <CompareBar />
      </div>
    </>
  );
}
