import Marquee from "@/components/motion/Marquee";
import SplitHeading from "@/components/motion/SplitHeading";
import MaskIcon from "@/components/ui/MaskIcon";
import { clients, follow } from "@/config/home";
import { siteConfig } from "@/config/site";

// Brand marks drawn as in the design's logo cards (text set in the brand
// colours, with the VELCRO® globe and the Coats chain mark).
function Logo({ brand }: { brand: "ykk" | "velcro" | "coats" }) {
  if (brand === "ykk") {
    return <span className="text-[26px]/none font-extrabold tracking-[-0.02em] text-[#1786cf]">YKK</span>;
  }
  if (brand === "velcro") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="grid size-6 place-items-center rounded-full bg-[#c8102e] text-[13px]/none font-bold text-white italic">v</span>
        <span className="text-[17px]/none font-bold tracking-[-0.01em] text-[#2b2b2b]">
          VELCRO<sup className="ml-0.5 text-[7px] font-normal">®</sup>
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid size-8 place-items-center rounded-full bg-[#0a5aa6] text-white">
        <MaskIcon src="/images/home/icons/coats-mark.svg" size={18} />
      </span>
      <span className="text-[13px]/none font-extrabold tracking-[0.08em] text-[#0a4f9c]">COATS</span>
    </span>
  );
}

const names = { ykk: "YKK", velcro: "VELCRO® Brand", coats: "Coats" };

// Logo rows slide in opposite directions: the top one to the left, the
// bottom one to the right. Hover pauses them.
export function Clients() {
  return (
    <section aria-labelledby="clients-title" className="text-center">
      <div className="mx-auto max-w-site px-4 md:px-8">
        <p className="inline-block bg-navy px-3.5 py-1 text-xs/[18px] font-medium tracking-[0.02em] text-white">{clients.tag}</p>
        <SplitHeading
          as="h2"
          id="clients-title"
          className="mx-auto mt-6 max-w-[640px] text-[34px]/[1.2] font-normal tracking-[-0.01em] text-[#08182b] sm:text-[48px]/[1.15]"
        >
          {clients.title}
        </SplitHeading>
      </div>
      <div className="mt-12 space-y-5 lg:mt-16">
        {clients.rows.map((row, r) => (
          <Marquee key={r} direction={r % 2 === 0 ? "left" : "right"} duration={45} label={r === 0 ? "Brands we supply" : undefined}>
            {[...row, ...row].map((brand, i) => (
              <div key={`${brand}-${i}`} className="py-3 pr-4">
                <div className="grid h-[78px] w-[180px] place-items-center bg-white shadow-[0_2px_10px_rgb(8_24_43/0.06)] ring-1 ring-black/[0.03] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_14px_24px_-12px_rgb(8_24_43/0.25)]">
                  <span className="sr-only">{names[brand]}</span>
                  <span aria-hidden="true">
                    <Logo brand={brand} />
                  </span>
                </div>
              </div>
            ))}
          </Marquee>
        ))}
      </div>
    </section>
  );
}

// Labels in the design: LinkedIn, Facebook, Instagram, Gmail
const followLabel = (label: string) => (label === "Email" ? "Gmail" : label);

export function FollowUs() {
  return (
    <section aria-labelledby="follow-title" className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
      <div className="flex flex-col gap-8 pt-12 pb-14 lg:flex-row lg:items-center lg:justify-between lg:pt-14">
        <div>
          <h2 id="follow-title" className="text-[26px]/9 font-normal text-[#0b2d5b] sm:text-[30px]/9">
            {follow.title}
          </h2>
          <p className="mt-2 text-[15px]/[22px] text-[#475569]">{follow.text}</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:flex">
          {siteConfig.footer.social.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target={s.href.startsWith("http") ? "_blank" : undefined}
                rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="group flex h-12 items-center gap-2.5 border border-[#d7dce3] px-[19px] text-sm/5 text-[#0b2d5b] transition-colors duration-300 hover:border-navy hover:bg-navy hover:text-white"
              >
                <MaskIcon src={s.icon} size={18} />
                {followLabel(s.label)}
                {s.href.startsWith("http") && <span className="sr-only">(opens in a new tab)</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
