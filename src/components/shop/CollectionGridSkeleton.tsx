// Placeholder with the category page's card grid layout (heading, count and
// sort, then the cards), so nothing jumps when the collections arrive.
export default function CollectionGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      <div className="flex flex-col gap-5 border-b border-gray-100 pb-5 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
        <div className="w-full max-w-[550px]">
          <div className="h-7 w-56 animate-pulse bg-gray-100" />
          <div className="mt-2 h-4 w-full animate-pulse bg-gray-100" />
          <div className="mt-1.5 h-4 w-2/3 animate-pulse bg-gray-100" />
        </div>
        <div className="flex shrink-0 items-center gap-4 sm:pt-4">
          <span className="h-4 w-24 animate-pulse bg-gray-100" />
          <span className="h-7.5 w-41.5 animate-pulse bg-gray-100" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-12.5">
        {Array.from({ length: count }, (_, i) => (
          <div key={i}>
            <div className="aspect-[3/4] animate-pulse bg-gray-100" />
            <div className="mt-4 h-4 w-3/4 animate-pulse bg-gray-100" />
            <div className="mt-2 h-3.5 w-11/12 animate-pulse bg-gray-100" />
            <div className="mt-3 h-3.5 w-24 animate-pulse bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
