// Banner placeholder shown while a category or collection streams in after a
// client navigation. Same height and navy ground as PageHero, so the page
// doesn't move when the real banner arrives.
export default function PageHeroSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-60 items-center justify-center bg-navy sm:h-72 lg:h-80">
      <div className="flex flex-col items-center px-4">
        <span className="h-4 w-40 animate-pulse bg-white/10" />
        <span className="mt-3 h-9 w-64 animate-pulse bg-white/10 sm:h-10 sm:w-80 lg:h-[53px] lg:w-[420px]" />
        <span className="mt-3 h-4 w-52 animate-pulse bg-white/10" />
      </div>
    </div>
  );
}
