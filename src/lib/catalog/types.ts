// Catalogue types shared by the server (API routes, server components) and
// the browser (TanStack Query hooks). Everything here must stay
// JSON-serialisable: API responses and server-prefetched query data use
// exactly these shapes.

export type Image = { src: string; alt: string };

export type Category = {
  slug: string;
  name: string;
  // Short line under the heading on the category page
  description: string;
  banner: string;
  // Collections are the cards on the category page ("Select a Category")
  collectionCount: number;
};

export type Collection = {
  slug: string;
  categorySlug: string;
  // Card title on the category page, e.g. Metal Zippers
  name: string;
  // Heading on its product list page, e.g. YKK Metal Zippers
  title: string;
  // Breadcrumb label on product pages, e.g. Metal
  shortName: string;
  description: string;
  image: Image;
  banner: string;
  popularity: number;
  productCount: number;
};

export type PriceUnit = "metre" | "each" | "pack" | "cone" | "card" | "roll";

export type PriceTier = {
  min: number;
  max: number | null; // null = and above
  price: number; // GBP, ex VAT, per unit
};

export type ProductSummary = {
  slug: string;
  name: string;
  brand: string;
  image: Image;
  price: number; // GBP, ex VAT, per unit at the smallest quantity (first tier)
  fromPrice: number; // GBP, ex VAT, per unit at the biggest quantity (last tier)
  unit: PriceUnit;
  categorySlug: string;
  collectionSlug: string;
  madeToOrder: boolean;
};

export type ColourOption = { code: string; name: string; hex: string };
export type SelectOption = { value: string; label: string };
export type SliderOption = { value: string; label: string; use: string };

export type ProductOptions = {
  colours: ColourOption[];
  rollWidths: SelectOption[];
  rollQuantities: SelectOption[];
  sliders: SliderOption[];
  sliderQuantities: SelectOption[];
  topStoppers: SelectOption[];
  bottomStoppers: SelectOption[];
};

// Choices for products outside the zip range: thread shade and size, hook
// and loop width and side, ribbon width and reel. Each group is one choice
// on the product page; the key is where the basket keeps the answer.
export type ChoiceKey = "colour" | "size" | "style" | "putUp";
// extra: added to the unit price (ex VAT) when this choice is picked
export type Choice = { value: string; label: string; hex?: string; note?: string; extra?: number };
export type ChoiceGroup = {
  key: ChoiceKey;
  label: string; // "Thread shade", "Width", "Cone length"
  display: "swatches" | "cards" | "select";
  required: boolean;
  choices: Choice[];
};
export type ProductChoices = { title: string; groups: ChoiceGroup[] };

export type RatingSummary = {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
};

export type Product = ProductSummary & {
  sku: string;
  brandLine: string; // "YKK VISLON® · Element MB"
  colourLabel: string; // "580 Jet Black / Antique Brass"
  images: Image[];
  tiers: PriceTier[];
  minOrder: number;
  leadTimeWeeks: [number, number];
  // Zip configurator (Step 1 Zip, Step 2 Sliders & stoppers)
  options: ProductOptions | null;
  // Every other range: the choices its category needs
  choices: ProductChoices | null;
  rating: RatingSummary;
  description: string[];
  specifications: { label: string; value: string }[];
  delivery: string[];
  faqs: { question: string; answer: string }[];
  related: string[];
  breadcrumb: { label: string; href: string }[];
  // Set in the admin: search engine listing and extra search words
  seoTitle?: string;
  seoDescription?: string;
  searchTags?: string;
};

export type BuyerType = "trade" | "retail";

export type Review = {
  id: string;
  author: string;
  buyerType: BuyerType;
  verified: boolean;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  detail: string; // "580 Jet Black, ordered 50 m"
  date: string; // ISO date
  hasPhotos: boolean;
};

export type Page<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
};

export type ProductListResult = Page<ProductSummary> & {
  priceBounds: { min: number; max: number };
};

// Reviews load with an offset so the first block can be short (3, as in
// the design) and "Show all" can load bigger blocks after it.
export type ReviewPage = {
  items: Review[];
  total: number; // matching the current filter
  nextOffset: number | null;
};

// Header drop-down for one category: its collections, newest data from the
// catalogue so the menu follows what the admin publishes.
export type MenuCategory = {
  slug: string;
  name: string;
  description: string;
  banner: string;
  collections: { slug: string; name: string; description: string; image: Image; href: string }[];
};

// A made-to-order page: the catalogue products a specification starts from,
// grouped by collection, with lead time and minimum order worked out from
// the products themselves.
export type MadeToOrderRange = {
  collections: { slug: string; name: string; count: number }[];
  products: ProductSummary[];
  leadTimeWeeks: [number, number] | null;
  minOrder: number | null;
};
