import type { Metadata } from "next";
import HomeHero from "@/components/home/HomeHero";
import LegacyStatement from "@/components/home/LegacyStatement";
import ProductsGrid from "@/components/home/ProductsGrid";
import IndustryGrid from "@/components/home/IndustryGrid";
import MadeToOrder from "@/components/home/MadeToOrder";
import BestSellers from "@/components/home/BestSellers";
import Expertise from "@/components/home/Expertise";
import OurStory from "@/components/home/OurStory";
import Testimonials from "@/components/home/Testimonials";
import { Clients, FollowUs } from "@/components/home/ClientsAndFollow";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  alternates: { canonical: "/" },
};

// Homepage, section by section as in the approved design (Home Page.png).
export default function Home() {
  return (
    <main id="main" className="flex flex-1 flex-col">
      <HomeHero />
      <LegacyStatement />
      <ProductsGrid />
      <div className="pt-4">
        <IndustryGrid />
        <MadeToOrder />
      </div>
      <div className="pt-24 lg:pt-28">
        <BestSellers />
      </div>
      <div className="pt-24 lg:pt-32">
        <Expertise />
      </div>
      <div className="pt-24 lg:pt-28">
        <OurStory />
      </div>
      <div className="pt-28 lg:pt-44">
        <Testimonials />
      </div>
      <div className="pt-24 lg:pt-28">
        <Clients />
      </div>
      <div className="pt-20 lg:pt-24">
        <FollowUs />
      </div>
    </main>
  );
}
