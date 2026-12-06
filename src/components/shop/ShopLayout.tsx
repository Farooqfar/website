import type { ReactNode } from "react";
import Container from "@/components/ui/Container";
import MobileFilters from "@/components/shop/MobileFilters";

// Sidebar + content grid used by the category and product list pages.
// On phones and tablets the sidebar moves into a "Browse and filter" panel.
export default function ShopLayout({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  return (
    <Container className="pt-8 pb-16 lg:pt-15 lg:pb-20">
      <div className="lg:grid lg:grid-cols-[227px_minmax(0,1fr)] lg:gap-x-12 xl:gap-x-[79px]">
        <aside className="hidden lg:block">{sidebar}</aside>
        <div className="mb-8 lg:hidden">
          <MobileFilters>{sidebar}</MobileFilters>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
