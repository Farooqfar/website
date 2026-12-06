import type { Metadata } from "next";
import PortalNav from "@/components/portal/PortalNav";
import { PortalLayout } from "@/components/portal/PortalUI";
import { tradeLinks } from "@/config/portal";

export const metadata: Metadata = {
  title: { template: "%s | Trade portal | A&N", default: "Trade portal | A&N" },
  robots: { index: false },
};

// The B2B trade portal. Each page checks the account inside <Suspense>
// (requireTradePage): signed-out visitors go to the trade login and
// applications still under review see their status there.
export default function TradePortalLayout({ children }: LayoutProps<"/trade">) {
  return <PortalLayout nav={<PortalNav title="Trade portal" links={tradeLinks} />}>{children}</PortalLayout>;
}
