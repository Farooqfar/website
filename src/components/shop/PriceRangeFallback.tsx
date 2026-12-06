// Same size as the price filter, shown while it loads
export default function PriceRangeFallback() {
  return (
    <div aria-hidden="true">
      <div className="flex items-center justify-between">
        <p className="text-[11px]/4 font-semibold tracking-[0.08em] text-gray-600 uppercase">Price range</p>
        <span className="h-3 w-20 animate-pulse bg-gray-100" />
      </div>
      <div className="mt-5 h-4">
        <div className="mt-[7px] h-0.5 bg-gray-200" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="h-[51px] border border-gray-200" />
        <div className="h-[51px] border border-gray-200" />
      </div>
    </div>
  );
}
