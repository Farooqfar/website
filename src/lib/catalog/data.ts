import "server-only";
import { optionPresets, zipColours } from "@/config/product-options";
import type {
  Category,
  Collection,
  Image,
  PriceTier,
  PriceUnit,
  Product,
  ProductChoices,
  ProductOptions,
  Review,
} from "@/lib/catalog/types";
import type { CatalogData } from "@/lib/store/types";

/*
  SAMPLE CATALOGUE for development.
  - Names, prices, the 8 YKK zip collections and the "Dyed Antique Brass
    VISLON" product page come from the approved designs.
  - Everything else (extra variants, specifications, FAQs, ratings and ALL
    reviews) is placeholder content so the pages have something to show.
  - Reviews here are NOT real customer reviews. They must be replaced by
    verified reviews from the backend before launch.
  The NestJS API replaces this file in weeks 3–9; keep the shapes in
  types.ts so the frontend doesn't change.
*/

// Deterministic pseudo-random numbers, so the sample data is identical on
// every server render.
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function tiersFrom(base: number): PriceTier[] {
  return [
    { min: 1, max: 9, price: round2(base) },
    { min: 10, max: 49, price: round2(base * 0.9) },
    { min: 50, max: 99, price: round2(base * 0.8) },
    { min: 100, max: 499, price: round2(base * 0.7) },
    { min: 500, max: null, price: round2(base * 0.6) },
  ];
}

const img = (src: string, alt: string): Image => ({ src, alt });

// ---------------------------------------------------------------- categories

const baseCategories: Category[] = [
  {
    slug: "ykk-zips",
    name: "YKK Zips",
    description:
      "Main UK & European supplier for 100% YKK zip fasteners for over 55 years — bespoke specifications available, with over 99% supplied in eco-friendly YKK NATULON® recycled materials.",
    banner: "/images/banners/ykk-zips.webp",
    collectionCount: 0,
  },
  {
    slug: "ribbons",
    name: "Ribbons",
    description:
      "Satin and grosgrain ribbons from stock colours, cut to length or dyed to match your colour card.",
    banner: "/images/banners/denim-zip.webp",
    collectionCount: 0,
  },
  {
    slug: "velcro",
    name: "VELCRO® Brand Fasteners",
    description:
      "Genuine VELCRO® Brand hook and loop, sew-on and adhesive, in widths and colours for apparel, medical and industrial use.",
    banner: "/images/banners/denim-zip.webp",
    collectionCount: 0,
  },
  {
    slug: "coats-threads",
    name: "COATS Threads",
    description:
      "Coats industrial sewing threads for apparel, workwear and technical products, matched to your colour card.",
    banner: "/images/banners/denim-zip.webp",
    collectionCount: 0,
  },
  {
    slug: "master-colour-cards",
    name: "Master Colour Cards",
    description:
      "Physical YKK and Coats colour cards, so you can match tape and thread shades exactly before you order.",
    banner: "/images/banners/denim-zip.webp",
    collectionCount: 0,
  },
];

// --------------------------------------------------------------- collections

type CollectionSeed = Omit<Collection, "productCount" | "banner" | "title" | "shortName"> & {
  banner?: string;
  title?: string;
  shortName?: string;
  listed?: boolean;
};

const collectionSeeds: CollectionSeed[] = [
  // From the approved category page design, in its order
  { slug: "metal-zippers", categorySlug: "ykk-zips", name: "Metal Zippers", description: "Standard brass, nickel & aluminium teeth", image: img("/images/collections/metal-zippers.webp", "YKK metal zip with silver teeth on black tape"), popularity: 100 },
  { slug: "vislon-zippers", categorySlug: "ykk-zips", name: "Vislon Plastic Moulded Zippers", description: "Lightweight injected polyacetal resin teeth", image: img("/images/collections/vislon-zippers.webp", "YKK Vislon zip with tan moulded teeth"), popularity: 92 },
  { slug: "coil-zippers", categorySlug: "ykk-zips", name: "Coil Zippers", description: "Flexible continuous nylon monofilament spiral", image: img("/images/collections/coil-zippers.webp", "Navy YKK coil zip"), popularity: 88 },
  { slug: "excella-zippers", categorySlug: "ykk-zips", name: "Polished Metal Zippers - Excella", shortName: "Excella", description: "Luxury mirror-polished precision elements", image: img("/images/collections/excella-zippers.webp", "YKK Excella polished metal zip"), popularity: 70 },
  { slug: "water-repellent-coil-zippers", categorySlug: "ykk-zips", name: "Water Repellent Coil Zippers", description: "AquaGuard® PU-coated technical outerwear", image: img("/images/collections/water-repellent-coil-zippers.webp", "Black water repellent coil zip"), popularity: 76 },
  { slug: "water-repellent-vislon-zippers", categorySlug: "ykk-zips", name: "Water Repellent Vislon Plastic Moulded Zippers", description: "Weatherproof molded resin for marine & alpine", image: img("/images/collections/water-repellent-vislon-zippers.webp", "Navy water repellent Vislon zip"), popularity: 64 },
  { slug: "invisible-zippers", categorySlug: "ykk-zips", name: "Invisible Zippers", description: "Concealed seam-blend couture coil", image: img("/images/collections/invisible-zippers.webp", "Navy invisible zip"), popularity: 81 },
  { slug: "metal-jean-zippers", categorySlug: "ykk-zips", name: "Metal Jean Zippers", description: "Heavy-duty antique brass & locking sliders", image: img("/images/collections/metal-jean-zippers.webp", "Antique brass jean zip on cream tape"), popularity: 85 },
  // Accessories shown in "Pairs well with"; not a card on the category page
  { slug: "zip-accessories", categorySlug: "ykk-zips", name: "Sliders & Stops", description: "Replacement sliders, top and bottom stops", image: img("/images/products/auto-lock-slider-antique-brass.webp", "Antique brass auto-lock slider"), popularity: 40, listed: false },
  // Other categories (sample)
  { slug: "satin-ribbons", categorySlug: "ribbons", name: "Satin Ribbons", description: "Double-faced satin in stock colours", image: img("/images/collections/render-ribbons.webp", "Reel of pink satin ribbon"), popularity: 60 },
  { slug: "hook-and-loop", categorySlug: "velcro", name: "Sew-on Hook and Loop", description: "VELCRO® Brand tape in standard widths", image: img("/images/collections/render-velcro.webp", "Strip of VELCRO Brand hook and loop"), popularity: 66 },
  { slug: "epic-threads", categorySlug: "coats-threads", name: "Coats Epic", description: "Poly-poly core-spun thread for apparel", image: img("/images/collections/render-threads.webp", "Cone of gold Coats thread"), popularity: 72 },
  { slug: "ykk-colour-cards", categorySlug: "master-colour-cards", name: "YKK Colour Cards", description: "Tape shade cards for exact matching", image: img("/images/collections/render-zips.webp", "YKK zip on a light grey background"), popularity: 50 },
];

// ------------------------------------------------------------------ products

// The zip configurator: the tape colours vary, the rest is standard
export const zipOptions = (colours: ProductOptions["colours"]): ProductOptions => ({
  colours,
  rollWidths: [
    { value: "no-5", label: "No. 5 (5 mm teeth)" },
    { value: "no-8", label: "No. 8 (8 mm teeth)" },
    { value: "no-10", label: "No. 10 (10 mm teeth)" },
  ],
  rollQuantities: [
    { value: "cut", label: "Cut to length" },
    { value: "roll-100", label: "100 m roll" },
    { value: "roll-200", label: "200 m roll" },
  ],
  sliders: [
    { value: "auto-lock", label: "Auto-Lock", use: "Apparel & outerwear" },
    { value: "non-locking", label: "Non-Locking", use: "Bags & luggage" },
  ],
  sliderQuantities: [
    { value: "1-per-m", label: "1 per metre" },
    { value: "2-per-m", label: "2 per metre" },
    { value: "none", label: "No sliders" },
  ],
  topStoppers: [
    { value: "matching", label: "Matching finish" },
    { value: "none", label: "None" },
  ],
  bottomStoppers: [
    { value: "matching", label: "Matching finish" },
    { value: "open-end", label: "Open-end box and pin" },
    { value: "none", label: "None" },
  ],
});

// The first five YKK shades, as on the product page design
const standardColours = zipColours.slice(0, 5);

// A category's choices as the product page shows them
const choicesFrom = (categorySlug: string): ProductChoices => {
  const { title, groups } = optionPresets[categorySlug];
  return { title, groups };
};

type ProductSeed = {
  slug: string;
  sku?: string;
  name: string;
  brand?: string;
  brandLine?: string;
  collectionSlug: string;
  images: Image[];
  price: number;
  unit?: PriceUnit;
  tiers?: PriceTier[];
  madeToOrder?: boolean;
  minOrder?: number;
  leadTimeWeeks?: [number, number];
  colourLabel?: string;
  options?: ProductOptions | null;
  choices?: ProductChoices | null;
  description?: string[];
  specifications?: { label: string; value: string }[];
  related?: string[];
  popularity?: number;
  addedDaysAgo?: number;
  rating?: { average: number; distribution: [number, number, number, number, number] };
};

const metalBase: { file: string; name: string; price: number }[] = [
  { file: "metal-antique-copper-light", name: "YKK Metal Antique Copper Slider And Teeth", price: 2.85 },
  { file: "metal-golden-brass-light", name: "YKK Metal Golden Brass Slider And Teeth", price: 1.45 },
  { file: "metal-aluminium-light", name: "YKK Metal Aluminium Slider And Teeth", price: 1.95 },
  { file: "metal-antique-copper-dark", name: "YKK Metal Antique Copper Slider And Teeth", price: 1.2 },
  { file: "metal-black-oxidised-dark", name: "YKK Metal Black Oxidised Slider And Teeth", price: 3.4 },
  { file: "metal-antique-silver-dark", name: "YKK Metal Antique Silver Slider And Teeth", price: 4.6 },
  { file: "metal-golden-brass-light-2", name: "YKK Metal Golden Brass Slider And Teeth", price: 2.1 },
  { file: "metal-antique-copper-light-2", name: "YKK Metal Antique Copper Slider And Teeth", price: 1.75 },
  { file: "metal-golden-brass-light-3", name: "YKK Metal Golden Brass Slider And Teeth", price: 3.15 },
];
const gauges = ["No. 5", "No. 8", "No. 10"];

const metalSeeds: ProductSeed[] = Array.from({ length: 24 }, (_, i) => {
  const base = metalBase[i % metalBase.length];
  const gauge = gauges[Math.floor(i / metalBase.length) % gauges.length];
  const price = round2(base.price + Math.floor(i / metalBase.length) * 0.35);
  const name = `${base.name}, ${gauge}`;
  return {
    slug: `${base.file.replace(/-(light|dark)(-\d)?$/, "")}-${gauge.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${i + 1}`.replace(/-+/g, "-"),
    name,
    brandLine: `YKK Metal · ${gauge}`,
    collectionSlug: "metal-zippers",
    images: [img(`/images/products/${base.file}.webp`, `${base.name} on black tape`)],
    price,
    popularity: 100 - ((i * 37) % 60),
    addedDaysAgo: (i * 11) % 90,
  };
});

const pdpSlug = "dyed-antique-brass-vislon-element-mb";

const productSeeds: ProductSeed[] = [
  {
    slug: pdpSlug,
    sku: "YKK-VSL-MB-AB",
    name: "Dyed Antique Brass VISLON (Element MB)",
    brandLine: "YKK VISLON® · Element MB",
    collectionSlug: "vislon-zippers",
    colourLabel: "580 Jet Black / Antique Brass",
    images: [
      img("/images/products/vislon-antique-brass-main.webp", "Close-up of antique brass VISLON teeth on black tape"),
      img("/images/products/vislon-antique-brass-2.webp", "Black VISLON zip with antique brass teeth, front"),
      img("/images/products/vislon-antique-brass-3.webp", "Black VISLON zip with antique brass teeth, back"),
      img("/images/products/vislon-antique-brass-4.webp", "Open VISLON zip with antique brass slider"),
    ],
    price: 10,
    tiers: [
      { min: 1, max: 9, price: 10 },
      { min: 10, max: 49, price: 9 },
      { min: 50, max: 99, price: 8 },
      { min: 100, max: 499, price: 7 },
      { min: 500, max: null, price: 6 },
    ],
    madeToOrder: true,
    minOrder: 10,
    leadTimeWeeks: [3, 4],
    description: [
      "YKK VISLON® Element MB combines the lightweight corrosion resistance of injected polyacetal resin teeth with an authentic dyed antique brass metallic finish. Engineered for heavy-duty outerwear, technical workwear, bags, and luggage, each roll is manufactured to your exact tape colour, slider mechanism, and stopper specification.",
      "Over 99% of YKK zippers supplied by A&N Trimmings are available in YKK NATULON® recycled PET tape as standard.",
    ],
    related: ["auto-lock-slider-antique-brass", "top-stops-antique-brass-pack-of-10", "bottom-stops-antique-brass-pack-of-10", "coats-epic-80-black-5000m"],
    popularity: 98,
    addedDaysAgo: 6,
    rating: { average: 4.8, distribution: [0, 0, 1, 3, 30] },
  },
  ...metalSeeds,
  // A few products for the other zip collections, using their card photo
  ...collectionSeeds
    .filter((c) => c.categorySlug === "ykk-zips" && c.slug !== "metal-zippers" && c.listed !== false)
    .flatMap((c, ci) =>
      ["Standard", "Heavy Duty", "Lightweight"].map<ProductSeed>((variant, vi) => ({
        slug: `${c.slug}-${variant.toLowerCase().replace(/\s+/g, "-")}`,
        name: `YKK ${c.name.replace(/ Zippers?/, "")} Zip, ${variant}`,
        collectionSlug: c.slug,
        images: [c.image],
        price: round2(1.6 + ci * 0.45 + vi * 0.6),
        popularity: 80 - ci * 5 - vi * 3,
        addedDaysAgo: (ci * 13 + vi * 7) % 80,
      })),
    ),
  // Pairs well with (from the product page design)
  { slug: "auto-lock-slider-antique-brass", name: "Auto-lock slider, antique brass", collectionSlug: "zip-accessories", images: [img("/images/products/auto-lock-slider-antique-brass.webp", "Antique brass auto-lock zip slider")], price: 0.85, unit: "each", options: null, madeToOrder: false, minOrder: 1, leadTimeWeeks: [0, 1] },
  { slug: "top-stops-antique-brass-pack-of-10", name: "Top stops, antique brass, pack of 10", collectionSlug: "zip-accessories", images: [img("/images/products/top-stops-antique-brass.webp", "Ten antique brass zip top stops")], price: 1.2, unit: "pack", options: null, madeToOrder: false, minOrder: 1, leadTimeWeeks: [0, 1] },
  { slug: "bottom-stops-antique-brass-pack-of-10", name: "Bottom stops, antique brass, pack of 10", collectionSlug: "zip-accessories", images: [img("/images/products/bottom-stops-antique-brass.webp", "Black zip with an antique brass bottom stop")], price: 1.2, unit: "pack", options: null, madeToOrder: false, minOrder: 1, leadTimeWeeks: [0, 1] },
  { slug: "coats-epic-80-black-5000m", name: "Coats Epic 80 thread, black, 5,000 m cone", brand: "Coats", collectionSlug: "epic-threads", images: [img("/images/products/coats-epic-80-black.webp", "Black cone of Coats Epic 80 thread")], price: 6.5, unit: "cone", options: null, madeToOrder: false, minOrder: 1, leadTimeWeeks: [0, 1] },
  // Other categories (sample)
  { slug: "double-faced-satin-ribbon-pink-15mm", name: "Double-faced satin ribbon, rose pink, 15 mm", brand: "A&N", collectionSlug: "satin-ribbons", images: [img("/images/collections/render-ribbons.webp", "Reel of pink satin ribbon")], price: 0.42, unit: "metre", options: null, madeToOrder: false, minOrder: 5, leadTimeWeeks: [0, 1] },
  { slug: "velcro-brand-sew-on-hook-and-loop-25mm", name: "VELCRO® Brand sew-on hook and loop, 25 mm", brand: "VELCRO® Brand", collectionSlug: "hook-and-loop", images: [img("/images/collections/render-velcro.webp", "Strip of VELCRO Brand hook and loop")], price: 0.95, unit: "metre", options: null, madeToOrder: false, minOrder: 5, leadTimeWeeks: [0, 1] },
  { slug: "coats-epic-120-gold-5000m", name: "Coats Epic 120 thread, gold, 5,000 m cone", brand: "Coats", collectionSlug: "epic-threads", images: [img("/images/collections/render-threads.webp", "Cone of gold Coats thread")], price: 5.9, unit: "cone", options: null, madeToOrder: false, minOrder: 1, leadTimeWeeks: [0, 1] },
  { slug: "ykk-tape-shade-card", name: "YKK tape shade card", collectionSlug: "ykk-colour-cards", images: [img("/images/collections/render-zips.webp", "YKK zip on a light grey background")], price: 12, unit: "card", options: null, madeToOrder: false, minOrder: 1, leadTimeWeeks: [0, 1] },
  // One product per range with the choices its category needs (sample)
  {
    slug: "coats-epic-poly-poly-thread",
    sku: "COA-EPIC-PP",
    name: "Coats Epic poly-poly core-spun thread",
    brand: "Coats",
    brandLine: "Coats Epic · Poly-poly core-spun",
    collectionSlug: "epic-threads",
    images: [img("/images/collections/render-threads.webp", "Cone of gold Coats Epic thread")],
    price: 4.2,
    unit: "cone",
    options: null,
    choices: choicesFrom("coats-threads"),
    madeToOrder: false,
    minOrder: 1,
    leadTimeWeeks: [0, 1],
    description: [
      "Coats Epic is a polyester core wrapped in polyester, so it sews strong seams at speed without breaking or puckering. Pick the shade, the thread size for your fabric and the cone length.",
      "Shades match the Coats colour card. Send us a swatch and we'll match anything outside the stock range.",
    ],
    specifications: [
      { label: "Fibre", value: "Polyester core, polyester wrap" },
      { label: "Finish", value: "Lubricated for high-speed sewing" },
    ],
    popularity: 78,
    addedDaysAgo: 4,
  },
  {
    slug: "velcro-brand-sew-on-tape",
    sku: "VEL-SEW-ON",
    name: "VELCRO® Brand sew-on hook and loop tape",
    brand: "VELCRO® Brand",
    brandLine: "VELCRO® Brand · Sew-on",
    collectionSlug: "hook-and-loop",
    images: [img("/images/collections/render-velcro.webp", "Strip of VELCRO Brand hook and loop")],
    price: 0.78,
    unit: "metre",
    options: null,
    choices: choicesFrom("velcro"),
    madeToOrder: false,
    minOrder: 1,
    leadTimeWeeks: [0, 1],
    description: [
      "Genuine VELCRO® Brand sew-on tape for garments, bags, covers and medical products. Choose the hook side, the loop side or both, then the colour and width.",
      "Cut to length from 1 metre, or on 25 metre rolls for production.",
    ],
    specifications: [
      { label: "Backing", value: "Sew-on, no adhesive" },
      { label: "Material", value: "Nylon hook, nylon loop" },
    ],
    popularity: 70,
    addedDaysAgo: 5,
  },
  {
    slug: "double-faced-satin-ribbon",
    sku: "ANR-SAT-DF",
    name: "Double-faced satin ribbon",
    brand: "A&N",
    brandLine: "A&N · Satin ribbons",
    collectionSlug: "satin-ribbons",
    images: [img("/images/collections/render-ribbons.webp", "Reel of pink satin ribbon")],
    price: 0.32,
    unit: "metre",
    options: null,
    choices: choicesFrom("ribbons"),
    madeToOrder: false,
    minOrder: 5,
    leadTimeWeeks: [0, 1],
    description: [
      "Soft double-faced satin, shiny on both sides, for labels, hangers, packaging and trims. Pick the colour, the width and how you'd like it supplied.",
    ],
    specifications: [
      { label: "Weave", value: "Double-faced satin" },
      { label: "Material", value: "100% polyester" },
      { label: "Edge", value: "Woven edge, won't fray" },
    ],
    popularity: 62,
    addedDaysAgo: 6,
  },
];

// ------------------------------------------------------------- build output

export type CategoryRow = Category & { hidden: boolean; custom: boolean };
export type CollectionRow = Collection & { listed: boolean; hidden: boolean; custom: boolean };
export type Catalog = {
  categories: CategoryRow[];
  collections: CollectionRow[];
  // Every product, drafts included (the storefront filters them out)
  products: Product[];
  // Extra fields used only for sorting
  productMeta: Map<string, { popularity: number; addedDaysAgo: number }>;
  // Products made in the admin, which it can also delete
  custom: Set<string>;
};

type CollectionBuild = CollectionSeed & { hidden: boolean; custom: boolean };

const EMPTY: CatalogData = { categories: {}, collections: {}, products: [] };

function shortNameOf(c: CollectionSeed) {
  return c.shortName ?? c.name.replace(/ (Plastic Moulded )?Zippers?$/, "").replace(/ - Excella$/, " Excella");
}

function titleOf(c: CollectionSeed) {
  return c.title ?? (c.categorySlug === "ykk-zips" ? `YKK ${c.name}` : c.name);
}

function buildProduct(seed: ProductSeed, collection: CollectionSeed, category: Category): Product {
  const rand = seeded(seed.slug);
  const tiers = seed.tiers ?? tiersFrom(seed.price);
  const brand = seed.brand ?? "YKK";
  const isZip = category.slug === "ykk-zips" && collection.slug !== "zip-accessories";
  const distribution = seed.rating?.distribution ?? [0, 0, Math.floor(rand() * 2), 1 + Math.floor(rand() * 4), 3 + Math.floor(rand() * 12)];
  const count = distribution.reduce((a, b) => a + b, 0);
  const average =
    seed.rating?.average ?? round2(distribution.reduce((sum, n, i) => sum + n * (i + 1), 0) / Math.max(count, 1));
  const unit = seed.unit ?? "metre";
  const options = seed.options === undefined ? (isZip ? zipOptions(standardColours) : null) : seed.options;
  const choices = options ? null : (seed.choices ?? null);

  return {
    slug: seed.slug,
    name: seed.name,
    brand,
    image: seed.images[0],
    price: tiers[0].price,
    fromPrice: tiers[tiers.length - 1].price,
    unit,
    categorySlug: category.slug,
    collectionSlug: collection.slug,
    madeToOrder: seed.madeToOrder ?? isZip,
    sku: seed.sku ?? `${brand.replace(/[^A-Z]/gi, "").slice(0, 3).toUpperCase()}-${seed.slug.split("-").slice(0, 3).map((p) => p.slice(0, 3).toUpperCase()).join("-")}`,
    brandLine: seed.brandLine ?? `${brand} · ${collection.name}`,
    colourLabel: seed.colourLabel ?? (isZip ? "580 Jet Black" : ""),
    images: seed.images,
    tiers,
    minOrder: seed.minOrder ?? (isZip ? 10 : 1),
    leadTimeWeeks: seed.leadTimeWeeks ?? (isZip ? [3, 4] : [0, 1]),
    options,
    choices,
    rating: {
      average,
      count,
      distribution: { 1: distribution[0], 2: distribution[1], 3: distribution[2], 4: distribution[3], 5: distribution[4] },
    },
    description: seed.description ?? [
      `${seed.name} from the ${collection.name} range. ${collection.description}.`,
      isZip
        ? "Supplied to your tape colour, slider and stopper specification. YKK NATULON® recycled tape is available on most colours."
        : "Supplied from UK stock. Trade customers get volume pricing and pay on account.",
    ],
    specifications: [
      { label: "Brand", value: brand },
      { label: "Range", value: collection.name },
      { label: "Sold per", value: unit },
      { label: "Minimum order", value: `${seed.minOrder ?? (isZip ? 10 : 1)} ${unit === "metre" ? "m" : unit}` },
      ...(isZip && !seed.specifications
        ? [
            { label: "Tape", value: "Polyester, YKK NATULON® recycled available" },
            { label: "Gauges", value: "No. 5, No. 8, No. 10" },
          ]
        : []),
      // What the product page lets the buyer choose, e.g. "Widths: 16 mm, 20 mm"
      ...(choices?.groups ?? [])
        .filter((g) => g.display !== "swatches" && g.choices.length > 1)
        .map((g) => ({ label: g.label, value: g.choices.map((c) => c.label.split(",")[0]).join(", ") })),
      ...(choices?.groups ?? [])
        .filter((g) => g.display === "swatches")
        .map((g) => ({ label: g.label, value: `${g.choices.length} stock shade${g.choices.length === 1 ? "" : "s"}` })),
      ...(seed.specifications ?? []),
    ],
    delivery: [
      seed.madeToOrder ?? isZip
        ? `Made to order and dispatched in ${(seed.leadTimeWeeks ?? [3, 4]).join("–")} weeks.`
        : "In stock items are dispatched within 1 working day.",
      "UK delivery is free on trade orders over £150 ex. VAT. EU and worldwide delivery is quoted at checkout.",
      "Unused stock items can be returned within 30 days. Made-to-order items can't be returned unless they're faulty.",
    ],
    faqs: [
      { question: "Can I order a sample first?", answer: "Yes. Trade customers can request one free sample per product. Ask from the quote form." },
      { question: "Do you match custom colours?", answer: "Yes. Send us your colour card reference or a physical swatch and we'll match the tape." },
    ],
    related: seed.related ?? [],
    breadcrumb: [
      { label: "Home", href: "/" },
      { label: category.name, href: `/collections/${category.slug}` },
      { label: shortNameOf(collection), href: `/collections/${category.slug}/${collection.slug}` },
    ],
  };
}

const DAY = 86_400_000;

// The catalogue as the shop sells it: the sample data above with the
// categories, sub-categories and products staff add or change in the admin.
// `now` dates products made in the admin for "New in" and "Newest" sorting.
export function buildCatalog(extra: CatalogData = EMPTY, now = 0): Catalog {
  const baseCategorySlugs = new Set(baseCategories.map((c) => c.slug));
  const categories: CategoryRow[] = [
    ...baseCategories.map((c) => {
      const e = extra.categories[c.slug];
      return {
        ...c,
        name: e?.name || c.name,
        description: e?.description || c.description,
        banner: e?.banner || c.banner,
        hidden: e?.hidden ?? false,
        custom: false,
      };
    }),
    ...Object.values(extra.categories)
      .filter((e) => e.custom && !baseCategorySlugs.has(e.slug))
      .map((e) => ({ slug: e.slug, name: e.name, description: e.description, banner: e.banner, collectionCount: 0, hidden: e.hidden, custom: true })),
  ];
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

  const baseCollectionSlugs = new Set(collectionSeeds.map((c) => c.slug));
  const seeds: CollectionBuild[] = [
    ...collectionSeeds.map((c) => {
      const e = extra.collections[c.slug];
      if (!e) return { ...c, hidden: false, custom: false };
      const renamed = !!e.name && e.name !== c.name;
      return {
        ...c,
        name: e.name || c.name,
        // A new name makes a new heading and breadcrumb label
        title: renamed ? undefined : c.title,
        shortName: renamed ? undefined : c.shortName,
        description: e.description || c.description,
        image: e.image ? img(e.image, c.image.alt) : c.image,
        banner: e.banner ?? c.banner,
        hidden: e.hidden,
        custom: false,
      };
    }),
    ...Object.values(extra.collections)
      .filter((e) => e.custom && !baseCollectionSlugs.has(e.slug) && categoryBySlug.has(e.categorySlug))
      .map((e) => ({
        slug: e.slug,
        categorySlug: e.categorySlug,
        name: e.name,
        title: e.name,
        shortName: e.name,
        description: e.description,
        image: img(e.image, e.name),
        banner: e.banner ?? undefined,
        popularity: 55,
        hidden: e.hidden,
        custom: true,
      })),
  ];
  const collectionBySlug = new Map(seeds.map((c) => [c.slug, c]));

  const baseProductSlugs = new Set(productSeeds.map((p) => p.slug));
  const customSeeds: ProductSeed[] = extra.products
    .filter((p) => collectionBySlug.has(p.collectionSlug) && !baseProductSlugs.has(p.slug))
    .map((p) => ({
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      collectionSlug: p.collectionSlug,
      images: p.images,
      price: p.tiers[0].price,
      unit: p.unit,
      tiers: p.tiers,
      madeToOrder: p.madeToOrder,
      minOrder: p.minOrder,
      leadTimeWeeks: p.leadTimeWeeks,
      colourLabel: p.colourLabel,
      options: p.options,
      choices: p.choices,
      description: p.description.length ? p.description : undefined,
      specifications: p.specifications,
      popularity: 50,
      addedDaysAgo: now ? Math.max(0, Math.floor((now - Date.parse(p.createdAt)) / DAY)) : 0,
      rating: { average: 0, distribution: [0, 0, 0, 0, 0] },
    }));
  const allSeeds = [...productSeeds, ...customSeeds];

  const products = allSeeds.map((seed) => {
    const collection = collectionBySlug.get(seed.collectionSlug);
    if (!collection) throw new Error(`Unknown collection ${seed.collectionSlug}`);
    return buildProduct(seed, collection, categoryBySlug.get(collection.categorySlug)!);
  });

  const collections: CollectionRow[] = seeds.map((c) => {
    const category = categoryBySlug.get(c.categorySlug)!;
    return {
      slug: c.slug,
      categorySlug: c.categorySlug,
      name: c.name,
      title: titleOf(c),
      shortName: shortNameOf(c),
      description: c.description,
      image: c.image,
      banner: c.banner ?? (c.slug === "metal-zippers" ? "/images/banners/denim-zip.webp" : category.banner),
      popularity: c.popularity,
      productCount: products.filter((p) => p.collectionSlug === c.slug).length,
      listed: c.listed !== false,
      hidden: c.hidden,
      custom: c.custom,
    };
  });

  for (const category of categories) {
    category.collectionCount = collections.filter((c) => c.categorySlug === category.slug && c.listed && !c.hidden).length;
  }

  return {
    categories,
    collections,
    products,
    productMeta: new Map(allSeeds.map((s) => [s.slug, { popularity: s.popularity ?? 50, addedDaysAgo: s.addedDaysAgo ?? 30 }])),
    custom: new Set(customSeeds.map((s) => s.slug)),
  };
}

// The catalogue without admin changes: sample orders and the first seed
// use it. Everything else reads lib/catalog/source.ts.
const base = buildCatalog();
export const categories = base.categories;
export const collections = base.collections;
export const products = base.products;
export const productMeta = base.productMeta;

// ------------------------------------------------------------------- reviews

const designReviews: Omit<Review, "id">[] = [
  { author: "Daniel K.", buyerType: "trade", verified: true, rating: 5, title: "Colour match was spot on", body: "Matched our 580 black webbing exactly. The teeth look like real brass without the weight, which is what we wanted for a run of field jackets.", detail: "580 Jet Black, ordered 50 m", date: "2026-11-12", hasPhotos: false },
  { author: "Priya S.", buyerType: "retail", verified: true, rating: 5, title: "Slider runs smoothly on the chain", body: "Bought the auto-lock sliders with it. They fitted first time and the stoppers came in the same antique finish.", detail: "580 Jet Black, ordered 10 m", date: "2026-11-03", hasPhotos: false },
  { author: "Mark T.", buyerType: "trade", verified: true, rating: 4, title: "Good quality, plan for the lead time", body: "Made to order, so it took just under four weeks. Worth it for the finish, but order early if you have a deadline.", detail: "580 Jet Black, ordered 100 m", date: "2026-10-21", hasPhotos: false },
];

const sampleTitles = ["Consistent quality across rolls", "Exactly as specified", "Strong teeth, clean finish", "Reliable for production runs", "Good value at volume", "Matches our tape well", "Runs smoothly", "Fast reply on our quote"];
const sampleBodies = [
  "We use this on a regular production line and haven't had a rejected batch yet.",
  "The finish is even from roll to roll, which matters when garments are sold side by side.",
  "Ordering by the metre made it easy to test before committing to a full roll.",
  "Arrived well packed and labelled with the colour reference, so our team could check it quickly.",
];
const sampleNames = ["Laura M.", "James O.", "Hannah R.", "Tom W.", "Aisha B.", "Chris P.", "Sophie L.", "Ben H.", "Ella D.", "Omar F."];

export function reviewsFor(product: Product): Review[] {
  const rand = seeded(`${product.slug}:reviews`);
  const out: Review[] = [];
  const dist = product.rating.distribution;
  const ratings: Review["rating"][] = [];
  ([5, 4, 3, 2, 1] as const).forEach((r) => {
    for (let i = 0; i < dist[r]; i++) ratings.push(r);
  });
  const fixed = product.slug === pdpSlug ? designReviews : [];
  fixed.forEach((r, i) => out.push({ ...r, id: `${product.slug}-d${i}` }));
  // Remove the ratings already used by the design reviews
  for (const r of fixed) {
    const at = ratings.indexOf(r.rating);
    if (at >= 0) ratings.splice(at, 1);
  }
  let day = Date.UTC(2026, 9, 18);
  ratings.forEach((rating, i) => {
    day -= Math.floor(2 + rand() * 9) * 86400000;
    out.push({
      id: `${product.slug}-s${i}`,
      author: sampleNames[Math.floor(rand() * sampleNames.length)],
      buyerType: rand() > 0.45 ? "trade" : "retail",
      verified: rand() > 0.1,
      rating,
      title: sampleTitles[Math.floor(rand() * sampleTitles.length)],
      body: sampleBodies[Math.floor(rand() * sampleBodies.length)],
      detail: `${product.colourLabel.split(" / ")[0] || "Standard"}, ordered ${[10, 20, 50, 100][Math.floor(rand() * 4)]} ${product.unit === "metre" ? "m" : product.unit + "s"}`,
      date: new Date(day).toISOString().slice(0, 10),
      hasPhotos: rand() > 0.8,
    });
  });
  return out;
}
