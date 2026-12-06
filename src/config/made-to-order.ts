import type { ExtraField } from "@/components/content/EnquiryForm";
import type { IconName } from "@/components/ui/icon-data";

// The four made-to-order products. Each has its own page at
// /made-to-order/[slug] listing the catalogue products it starts from (live
// from the catalogue, so admin changes show up) and a specification form
// whose extra fields fit that product.
// Wording comes from the category descriptions and the homepage copy.

export type MadeToOrderSlug = "zips" | "threads" | "velcro" | "ribbons";

export type MadeToOrderProduct = {
  slug: MadeToOrderSlug;
  categorySlug: string;
  name: string;
  title: string;
  intro: string;
  art: string;
  artWidth: number;
  banner: string;
  specs: { icon: IconName; name: string; text: string }[];
  fields: ExtraField[];
  formTitle: string;
  messagePlaceholder: string;
};

export const madeToOrderProducts: MadeToOrderProduct[] = [
  {
    slug: "zips",
    categorySlug: "ykk-zips",
    name: "YKK zips",
    title: "YKK zips to your specification",
    intro:
      "Choose the chain, slider and tape colour, and we cut every zip to your length. Bespoke specifications are available across the YKK range, with over 99% supplied in YKK NATULON® recycled materials.",
    art: "/images/home/illustrations/ykk-zips.svg",
    artWidth: 115,
    banner: "/images/banners/ykk-zips.webp",
    specs: [
      { icon: "layers", name: "Chain", text: "Metal, Vislon, coil, invisible or Excella" },
      { icon: "ruler", name: "Length", text: "Cut to the length your pattern needs" },
      { icon: "palette", name: "Tape colour", text: "From the YKK shade card or your colour" },
      { icon: "tag", name: "Slider and puller", text: "Finish, locking or non-locking, your logo" },
    ],
    fields: [
      { name: "chain", label: "Zip type", type: "select", options: ["Metal", "Vislon moulded plastic", "Coil", "Invisible", "Excella polished metal", "Water repellent", "Not sure yet"] },
      { name: "length", label: "Length", placeholder: "For example 18 cm" },
      { name: "colour", label: "Tape colour", placeholder: "YKK shade code or Pantone", optional: true },
      { name: "quantity", label: "Quantity", type: "number", placeholder: "For example 500" },
    ],
    formTitle: "Send your zip specification",
    messagePlaceholder: "Slider and puller finish, open or closed end, stops, packing, and when you need them.",
  },
  {
    slug: "threads",
    categorySlug: "coats-threads",
    name: "Coats threads",
    title: "Coats threads matched to your colour",
    intro:
      "Coats industrial sewing threads for apparel, workwear and technical products, matched to your colour card and supplied in the quantity you need.",
    art: "/images/home/illustrations/coats-threads.svg",
    artWidth: 147,
    banner: "/images/collections/render-threads.webp",
    specs: [
      { icon: "palette", name: "Colour match", text: "Matched to your colour card or sample" },
      { icon: "layers", name: "Thread", text: "The Coats thread for the end use" },
      { icon: "box", name: "Quantity", text: "The number of cones your run needs" },
      { icon: "delivery", name: "Delivery", text: "To you or straight to your factory" },
    ],
    fields: [
      { name: "thread", label: "Thread", type: "select", options: ["Coats Epic", "Another Coats thread", "Not sure yet"] },
      { name: "colour", label: "Colour to match", placeholder: "Pantone, Coats shade or sample" },
      { name: "enduse", label: "End use", placeholder: "For example denim jeans", optional: true },
      { name: "quantity", label: "Cones", type: "number", placeholder: "For example 40" },
    ],
    formTitle: "Send your thread specification",
    messagePlaceholder: "Fabric, seam type, ticket if you know it, and when you need the thread.",
  },
  {
    slug: "velcro",
    categorySlug: "velcro",
    name: "VELCRO® Brand",
    title: "VELCRO® Brand hook and loop cut to size",
    intro:
      "Genuine VELCRO® Brand hook and loop, sew-on and adhesive, cut to your width, length and colour for apparel, medical and industrial use.",
    art: "/images/home/illustrations/velcro.svg",
    artWidth: 164,
    banner: "/images/collections/render-velcro.webp",
    specs: [
      { icon: "layers", name: "Type", text: "Sew-on or self-adhesive" },
      { icon: "ruler", name: "Width", text: "The width your product needs" },
      { icon: "scissors", name: "Length", text: "On the roll or cut to pieces" },
      { icon: "palette", name: "Colour", text: "Stock colours or matched" },
    ],
    fields: [
      { name: "type", label: "Type", type: "select", options: ["Sew-on", "Self-adhesive", "Not sure yet"] },
      { name: "width", label: "Width", placeholder: "For example 25 mm" },
      { name: "length", label: "Length or piece size", placeholder: "Roll length or piece size", optional: true },
      { name: "quantity", label: "Quantity", type: "number", placeholder: "Metres or pieces" },
    ],
    formTitle: "Send your hook and loop specification",
    messagePlaceholder: "Hook, loop or both, colour, the product it goes on, and when you need it.",
  },
  {
    slug: "ribbons",
    categorySlug: "ribbons",
    name: "Ribbons",
    title: "Ribbons cut and dyed to order",
    intro:
      "Polyester double satin and grosgrain ribbons from stock colours, cut to length or dyed to match your colour card.",
    art: "/images/home/illustrations/ribbons.svg",
    artWidth: 164,
    banner: "/images/collections/render-ribbons.webp",
    specs: [
      { icon: "layers", name: "Ribbon", text: "Double satin or grosgrain" },
      { icon: "ruler", name: "Width", text: "The width your design needs" },
      { icon: "palette", name: "Colour", text: "Stock colours or dyed to match" },
      { icon: "scissors", name: "Length", text: "On the reel or cut to length" },
    ],
    fields: [
      { name: "ribbon", label: "Ribbon", type: "select", options: ["Double satin", "Grosgrain", "Not sure yet"] },
      { name: "width", label: "Width", placeholder: "For example 15 mm" },
      { name: "colour", label: "Colour", placeholder: "Stock colour, Pantone or sample", optional: true },
      { name: "quantity", label: "Metres", type: "number", placeholder: "For example 1200" },
    ],
    formTitle: "Send your ribbon specification",
    messagePlaceholder: "Finish, cut lengths, packing, and when you need the ribbon.",
  },
];

export const madeToOrderBySlug = new Map(madeToOrderProducts.map((p) => [p.slug, p]));

// The steps are a real sequence, so they're numbered.
// PLACEHOLDER: step wording is written from the homepage line "Tell us your
// specification. We cut, match and pack it to order."; confirm with the client.
export const madeToOrderSteps = [
  { title: "Start from a product", text: "Pick the closest product in our range, or describe what you need." },
  { title: "Send your specification", text: "Length, colour, finish and quantity. Add your colour card or a sample if you have one." },
  { title: "Confirm the quote", text: "We reply with the price, the minimum order and the lead time for your specification." },
  { title: "Cut, matched and packed", text: "We make it to order and deliver it to you or your factory." },
];
