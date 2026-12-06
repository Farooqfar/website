import Button from "@/components/ui/Button";
import SplitHeading from "@/components/motion/SplitHeading";

type Action = { label: string; href: string };

// Navy closing band: a heading, one line and up to two actions
export default function CtaBand({ title, text, primary, secondary }: { title: string; text: string; primary: Action; secondary?: Action }) {
  return (
    <section className="bg-navy text-white">
      <div className="mx-auto flex max-w-site flex-col gap-8 px-4 py-16 md:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-20 xl:px-gutter">
        <div className="max-w-[640px]">
          <SplitHeading as="h2" className="text-[32px]/[1.15] font-light sm:text-[44px]/[1.1]">
            {title}
          </SplitHeading>
          <p className="mt-4 text-base/7 font-light text-white/75">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button href={primary.href} variant="secondary" arrow={false} className="border-white">
            {primary.label}
          </Button>
          {secondary && (
            <Button href={secondary.href} className="border border-white/40 bg-transparent hover:bg-white/10">
              {secondary.label}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
