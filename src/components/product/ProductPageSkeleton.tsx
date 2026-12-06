// Placeholder with the product page's layout (breadcrumb, gallery and buy
// box), shown while a product streams in after a client navigation.
export default function ProductPageSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-5 w-72 animate-pulse bg-gray-100" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,764fr)_minmax(0,532fr)] lg:gap-12">
        <div>
          <div className="h-9 w-44 animate-pulse bg-gray-100" />
          <div className="mt-4 aspect-[4/5] animate-pulse bg-gray-100" />
          <div className="mt-5 grid grid-cols-5 gap-2 sm:gap-3.5">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="aspect-square animate-pulse bg-gray-100" />
            ))}
          </div>
        </div>
        <div>
          <div className="h-4 w-40 animate-pulse bg-gray-100" />
          <div className="mt-2.5 h-8 w-full animate-pulse bg-gray-100 sm:h-10" />
          <div className="mt-2 h-8 w-2/3 animate-pulse bg-gray-100 sm:h-10" />
          <div className="mt-5 h-5 w-full animate-pulse bg-gray-100" />
          <div className="mt-6 h-8 w-56 animate-pulse bg-gray-100" />
          <div className="mt-6 h-24 animate-pulse bg-gray-100" />
          <div className="mt-6 h-64 animate-pulse bg-gray-100" />
          <div className="mt-4 h-56 animate-pulse bg-gray-100" />
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="h-13 animate-pulse bg-gray-100" />
            <div className="h-13 animate-pulse bg-gray-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
