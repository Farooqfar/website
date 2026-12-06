import Reveal from "@/components/motion/Reveal";
import SectionHeading from "@/components/home/SectionHeading";
import IndustryCards from "@/components/home/IndustryCards";
import { industrySection } from "@/config/home";
import { industries } from "@/lib/content/industries";

// "Explore our Industry": twelve sectors in a 4 × 3 grid. Each row opens into
// a card with the products that sector buys (IndustryCards).
export default function IndustryGrid() {
  return (
    <section aria-labelledby="industry-title" className="mx-auto max-w-site px-4 md:px-8 xl:px-gutter">
      <SectionHeading
        id="industry-title"
        eyebrow={industrySection.eyebrow}
        title={industrySection.title}
        titleSize="lg"
        aside={industrySection.aside}
      />
      <Reveal stagger={0.04} y={16}>
        <IndustryCards industries={industries} />
      </Reveal>
    </section>
  );
}
