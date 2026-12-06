import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import NotFoundContent from "@/components/layout/NotFoundContent";

// Addresses that match no route render here, outside the (site) group, so
// this page brings the storefront header and footer itself
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <NotFoundContent />
      <SiteFooter />
    </>
  );
}
