// The twelve sectors from the homepage's "Explore our Industry" grid.
// Each one has its own page at /industries/[slug], listed at /industries. Icons are the line icons
// from the approved Figma file (public/images/home/icons).
//
// The intros and product picks are written from A&N's own range (what they
// stock and make to order). The client should review them before launch.

export type Industry = {
  slug: string;
  name: string;
  icon: string;
  intro: string;
  needs: string[];
  // Collections that suit this sector, linked from its page
  picks: { label: string; href: string; note: string }[];
  // Product links in the homepage card when the sector is opened
  products: { label: string; href: string }[];
  tint: "blue" | "green" | "sand";
  // Banner on the sector page. PLACEHOLDER: the closest homepage photo until
  // the client sends one per sector.
  banner: string;
};

// Product links used by the homepage industry cards
const link = {
  zips: { label: "YKK Zips", href: "/collections/ykk-zips" },
  excella: { label: "YKK EXCELLA® zips", href: "/collections/ykk-zips/excella-zippers" },
  waterRepellent: { label: "Water-repellent YKK zips", href: "/collections/ykk-zips/water-repellent-coil-zippers" },
  threads: { label: "Coats Threads", href: "/collections/coats-threads" },
  velcro: { label: "VELCRO® Brand", href: "/collections/velcro" },
  metal: { label: "Enquire about metal fasteners", href: "/contact?topic=trade&product=metal-fasteners" },
  plastic: { label: "Enquire about plastic fasteners", href: "/contact?topic=trade&product=plastic-fasteners" },
  trade: { label: "Trade enquiry", href: "/contact?topic=trade" },
};

const productsFor: Record<string, { products: Industry["products"]; tint: Industry["tint"] }> = {
  "fashion-and-apparel": { products: [link.excella, link.threads, link.metal], tint: "blue" },
  "retail-and-garment-production": { products: [link.zips, link.threads, link.trade], tint: "green" },
  "workwear-and-ppe": { products: [link.zips, link.threads, link.velcro, link.plastic, link.trade], tint: "sand" },
  "sports-and-outdoor": { products: [link.waterRepellent, link.threads, link.velcro, link.plastic], tint: "green" },
  "bags-and-luggage": { products: [link.zips, link.threads, link.metal, link.plastic], tint: "green" },
  footwear: { products: [link.zips, link.threads, link.velcro, link.metal], tint: "green" },
  "furniture-and-upholstery": { products: [link.zips, link.threads, link.velcro], tint: "blue" },
  "automotive-and-transport": { products: [link.threads, link.velcro, link.plastic, link.trade], tint: "green" },
  "medical-and-orthopaedic": { products: [link.velcro, link.threads, link.plastic, link.trade], tint: "sand" },
  "canvas-marquees-and-events": { products: [link.zips, link.threads, link.velcro, link.metal], tint: "green" },
  "marine-and-outdoor-covers": { products: [link.waterRepellent, link.threads, link.velcro, link.metal, link.trade], tint: "green" },
  "defence-and-tactical": { products: [link.threads, link.velcro, link.plastic, link.metal, link.trade], tint: "green" },
};

const zips = (note: string) => ({ label: "YKK Zips", href: "/collections/ykk-zips", note });
const threads = (note: string) => ({ label: "Coats Threads", href: "/collections/coats-threads", note });
const velcro = (note: string) => ({ label: "VELCRO® Brand", href: "/collections/velcro", note });
const ribbons = (note: string) => ({ label: "Ribbons", href: "/collections/ribbons", note });
const cards = (note: string) => ({ label: "Master Colour Cards", href: "/collections/master-colour-cards", note });

const industryList: Omit<Industry, "products" | "tint" | "banner">[] = [
  {
    slug: "fashion-and-apparel",
    name: "Fashion & Apparel",
    icon: "/images/home/icons/fashion-and-apparel.svg",
    intro: "Trims for collections from first sample to full production, matched to your colour card.",
    needs: ["Invisible and metal zips for dresses and outerwear", "Colour-matched sewing threads", "Ribbons and finishing trims"],
    picks: [zips("Invisible, coil and Excella metal"), threads("Epic poly-poly in 1,000+ shades"), ribbons("Double-faced satin")],
  },
  {
    slug: "retail-and-garment-production",
    name: "Retail & Garment Production",
    icon: "/images/home/icons/retail-and-garment-production.svg",
    intro: "Dependable stock and repeat orders for production lines and store-group programmes.",
    needs: ["Consistent shades across repeat runs", "Cut-to-length zips packed per style", "Labelled cartons for each factory"],
    picks: [zips("Cut to length and packed per style"), threads("Core-spun for high-speed lines"), cards("Approve shades before bulk")],
  },
  {
    slug: "workwear-and-ppe",
    name: "Workwear & PPE",
    icon: "/images/home/icons/workwear-and-ppe.svg",
    intro: "Heavy-duty, flame-retardant and anti-static trims for uniforms and protective clothing.",
    needs: ["Heavy-duty metal and Vislon zips", "Flame-retardant hook and loop", "High-tenacity threads"],
    picks: [zips("Metal and Vislon, heavy gauges"), velcro("Flame-retardant hook and loop"), threads("High-tenacity polyester")],
  },
  {
    slug: "sports-and-outdoor",
    name: "Sports & Outdoor",
    icon: "/images/home/icons/sports-and-outdoor.svg",
    intro: "Water-repellent, stretch and lightweight trims for performance clothing and kit.",
    needs: ["Water-repellent coil zips", "Lightweight Vislon zips", "Stretch-friendly threads"],
    picks: [zips("Water repellent coil and Vislon"), velcro("Low-profile hook and loop"), threads("Stretch and bonded threads")],
  },
  {
    slug: "bags-and-luggage",
    name: "Bags & Luggage",
    icon: "/images/home/icons/bags-and-luggage.svg",
    intro: "Strong zips and closures for bags, cases and luggage that open thousands of times.",
    needs: ["Heavy-gauge coil and Vislon zips", "Two-way and lockable sliders", "Bonded nylon threads"],
    picks: [zips("Heavy coil, two-way sliders"), velcro("Heavy-duty sew-on tape"), threads("Bonded nylon")],
  },
  {
    slug: "footwear",
    name: "Footwear",
    icon: "/images/home/icons/footwear.svg",
    intro: "Zips, threads and fastenings for boots, trainers and orthopaedic footwear.",
    needs: ["Short-length metal and coil zips", "Bonded threads for uppers", "Hook and loop for straps"],
    picks: [zips("Short lengths, locking sliders"), threads("Bonded nylon for uppers"), velcro("Strap-width hook and loop")],
  },
  {
    slug: "furniture-and-upholstery",
    name: "Furniture & Upholstery",
    icon: "/images/home/icons/furniture-and-upholstery.svg",
    intro: "Continuous zip chain, upholstery threads and hook and loop for cushions and covers.",
    needs: ["Continuous coil chain by the metre", "UV-stable upholstery threads", "Wide hook and loop"],
    picks: [zips("Continuous chain by the metre"), threads("UV-stable upholstery threads"), velcro("Wide sew-on tape")],
  },
  {
    slug: "automotive-and-transport",
    name: "Automotive & Transport",
    icon: "/images/home/icons/automotive-and-transport.svg",
    intro: "Trims for seating, interiors and covers that meet transport specifications.",
    needs: ["Flame-retardant zips and tapes", "High-tenacity seating threads", "Hook and loop for panels"],
    picks: [zips("Flame-retardant options"), threads("High-tenacity seating threads"), velcro("Panel and trim fastening")],
  },
  {
    slug: "medical-and-orthopaedic",
    name: "Medical & Orthopaedic",
    icon: "/images/home/icons/medical-and-orthopaedic.svg",
    intro: "Soft, skin-friendly hook and loop and reliable zips for supports, braces and medical textiles.",
    needs: ["Soft-touch hook and loop", "Nickel-free metal zips", "Washable threads"],
    picks: [velcro("Soft-touch and one-wrap"), zips("Nickel-free options"), threads("Wash-resistant polyester")],
  },
  {
    slug: "canvas-marquees-and-events",
    name: "Canvas, Marquees & Events",
    icon: "/images/home/icons/canvas-marquees-and-events.svg",
    intro: "Heavy-duty zips, speciality threads and heavy-duty VELCRO® Brand for canvas and event structures.",
    needs: ["Number 10 heavy-duty zips", "UV-resistant threads", "Heavy-duty hook and loop"],
    picks: [zips("Heavy-duty Vislon and coil"), threads("UV-resistant speciality threads"), velcro("Heavy-duty hook and loop")],
  },
  {
    slug: "marine-and-outdoor-covers",
    name: "Marine & Outdoor Covers",
    icon: "/images/home/icons/marine-and-outdoor-covers.svg",
    intro: "Corrosion-free zips and UV-stable threads for boat covers, sprayhoods and outdoor furniture.",
    needs: ["Corrosion-free Vislon zips", "UV-stable PTFE and polyester threads", "Marine-grade hook and loop"],
    picks: [zips("Vislon, corrosion free"), threads("UV-stable threads"), velcro("Outdoor-grade hook and loop")],
  },
  {
    slug: "defence-and-tactical",
    name: "Defence & Tactical",
    icon: "/images/home/icons/defence-and-tactical.svg",
    intro: "MOD-spec trims in tactical colours, with full traceability on every order.",
    needs: ["MOD-approved zips and shades", "Infrared-reflectance threads", "Tactical hook and loop"],
    picks: [zips("MOD shades on request"), threads("IRR threads"), velcro("Tactical hook and loop")],
  },
];

const sectorPhoto = (name: string) => `/images/home/sector-${name}.webp`;
const banners: Record<string, string> = {
  "fashion-and-apparel": sectorPhoto("fashion-houses"),
  "retail-and-garment-production": sectorPhoto("store-groups"),
  "workwear-and-ppe": sectorPhoto("workwear"),
  "sports-and-outdoor": sectorPhoto("sports"),
  "bags-and-luggage": sectorPhoto("sports"),
  footwear: sectorPhoto("fashion-houses"),
  "furniture-and-upholstery": sectorPhoto("manufacturing"),
  "automotive-and-transport": sectorPhoto("manufacturing"),
  "medical-and-orthopaedic": sectorPhoto("manufacturing"),
  "canvas-marquees-and-events": sectorPhoto("canvas-events"),
  "marine-and-outdoor-covers": sectorPhoto("canvas-events"),
  "defence-and-tactical": sectorPhoto("workwear"),
};

export const industries: Industry[] = industryList.map((i) => ({ ...i, ...productsFor[i.slug], banner: banners[i.slug] ?? sectorPhoto("manufacturing") }));

export function getIndustry(slug: string) {
  return industries.find((i) => i.slug === slug) ?? null;
}
