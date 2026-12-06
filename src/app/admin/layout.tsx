import type { Metadata } from "next";

// The admin dashboard sits outside the storefront: no shop header, footer or
// offers bar, and never indexed.
export const metadata: Metadata = {
  title: { template: "%s | A&N admin", default: "A&N admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-white">{children}</div>;
}
