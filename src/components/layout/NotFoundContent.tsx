import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

// The "page not found" message, shared by the storefront's notFound() pages
// and the app-wide fallback for addresses that match no route
export default function NotFoundContent() {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Container className="py-24 text-center lg:py-32">
        <p className="text-sm font-medium text-navy">Page not found</p>
        <h1 className="mt-3 text-3xl font-semibold text-black">We couldn&apos;t find that page</h1>
        <p className="mx-auto mt-3 max-w-md text-sm/6 text-gray-600">
          The link may be old or the product may have moved. Try the full range or search from the top of the page.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button href="/products" size="md">
            Browse all products
          </Button>
          <Button href="/" variant="secondary" size="md">
            Go to the homepage
          </Button>
        </div>
      </Container>
    </main>
  );
}
