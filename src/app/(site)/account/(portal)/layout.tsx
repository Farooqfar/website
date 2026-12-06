import type { Metadata } from "next";
import PortalNav from "@/components/portal/PortalNav";
import { PortalLayout } from "@/components/portal/PortalUI";
import { accountLinks } from "@/config/portal";

export const metadata: Metadata = {
  title: { template: "%s | Your account | A&N", default: "Your account | A&N" },
  robots: { index: false },
};

// The customer account. Each page checks who's signed in inside <Suspense>
// (requireCustomerPage) and sends signed-out visitors to the login.
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return <PortalLayout nav={<PortalNav title="Your account" links={accountLinks} />}>{children}</PortalLayout>;
}
