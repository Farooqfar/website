import Link from "next/link";

export type Crumb = { label: string; href?: string };

// "Home / YKK Zips / Vislon / Product". The last item is the current page.
export default function Breadcrumbs({
  items,
  tone = "dark",
  className = "",
}: {
  items: Crumb[];
  tone?: "dark" | "light";
  className?: string;
}) {
  const colours =
    tone === "light"
      ? { link: "text-white/75 hover:text-white", current: "text-white/75", sep: "text-white/50" }
      : { link: "text-gray-500 hover:text-black", current: "font-medium text-black", sep: "text-gray-400" };
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-2">
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined} className={colours.current}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className={`transition-colors ${colours.link}`}>
                  {item.label}
                </Link>
              )}
              {!last && (
                <span aria-hidden="true" className={colours.sep}>
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
