// Placeholder with the product list's exact layout, so nothing jumps when
// the products arrive.
export default function ProductGridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      <div className="mb-8 flex items-center justify-end gap-6">
        <span className="h-4 w-20 animate-pulse bg-gray-100" />
        <span className="h-9.5 w-46.5 animate-pulse bg-gray-100" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-12.5">
        {Array.from({ length: count }, (_, i) => (
          <div key={i}>
            <div className="aspect-[3/4] animate-pulse bg-gray-100" />
            <div className="mt-4 h-4 w-4/5 animate-pulse bg-gray-100" />
            <div className="mt-3 h-4 w-12 animate-pulse bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
