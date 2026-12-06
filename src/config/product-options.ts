import type { ChoiceGroup, ColourOption, ProductChoices } from "@/lib/catalog/types";

// What a product page asks for in each category. Zips use the two-step zip
// configurator; every other range gets one step with the choices below.
// "Add product" in the admin starts from these lists, and staff tick the
// choices a product really comes in.
// PLACEHOLDER: shade codes, sizes and put-ups are sample values. Swap them
// for the client's own range when the product data arrives.

// YKK tape colours (codes from the YKK shade card)
export const zipColours: ColourOption[] = [
  { code: "580", name: "Jet Black", hex: "#17181b" },
  { code: "058", name: "Navy", hex: "#10284f" },
  { code: "566", name: "Olive", hex: "#4a5a36" },
  { code: "581", name: "Charcoal", hex: "#3d4450" },
  { code: "841", name: "Natural", hex: "#ebe9de" },
  { code: "501", name: "Optic White", hex: "#f7f7f5" },
  { code: "519", name: "Scarlet", hex: "#b3202a" },
  { code: "560", name: "Royal Blue", hex: "#1f4ea3" },
  { code: "572", name: "Stone", hex: "#b9ad97" },
  { code: "574", name: "Bottle Green", hex: "#1f4a35" },
];

const threadShades = [
  { value: "C1711", label: "Black", hex: "#141414" },
  { value: "C9752", label: "Optic White", hex: "#f8f8f6" },
  { value: "C5374", label: "Navy", hex: "#1b2b4d" },
  { value: "C6612", label: "Charcoal", hex: "#3c3f45" },
  { value: "C2142", label: "Scarlet", hex: "#b4232c" },
  { value: "C4320", label: "Royal Blue", hex: "#2350a8" },
  { value: "C7310", label: "Bottle Green", hex: "#1e4a36" },
  { value: "C3405", label: "Gold", hex: "#c79a2c" },
  { value: "C8550", label: "Stone", hex: "#bcae95" },
  { value: "C1220", label: "Pale Grey", hex: "#c8cacc" },
];

const hookAndLoopColours = [
  { value: "0001", label: "Black", hex: "#151515" },
  { value: "0010", label: "White", hex: "#f6f6f4" },
  { value: "0140", label: "Navy", hex: "#1b2846" },
  { value: "0175", label: "Beige", hex: "#d7c6a5" },
  { value: "0129", label: "Grey", hex: "#8b8f96" },
  { value: "0055", label: "Red", hex: "#b2232b" },
];

const ribbonColours = [
  { value: "R001", label: "Black", hex: "#151515" },
  { value: "R002", label: "Ivory", hex: "#f4efe2" },
  { value: "R117", label: "Rose Pink", hex: "#e8a3b3" },
  { value: "R250", label: "Red", hex: "#b8202d" },
  { value: "R365", label: "Navy", hex: "#1c2a4c" },
  { value: "R330", label: "Royal Blue", hex: "#2852a6" },
  { value: "R580", label: "Emerald", hex: "#1f6b4a" },
  { value: "R640", label: "Gold", hex: "#c99a33" },
  { value: "R012", label: "Silver Grey", hex: "#b8bcc2" },
  { value: "R731", label: "Burgundy", hex: "#6a1f2c" },
];

// Width in mm with what it adds per unit, ex VAT
const widths = (list: [number, number][]) => list.map(([mm, extra]) => ({ value: `${mm}mm`, label: `${mm} mm`, ...(extra ? { extra } : {}) }));

export type OptionPreset = ProductChoices & {
  // Extra rows offered for the Specifications tab
  specs: string[];
};

// Keyed by category slug. Categories made in the admin use "default".
export const optionPresets: Record<string, OptionPreset> = {
  "coats-threads": {
    title: "Step 1 – Thread",
    specs: ["Fibre", "Ticket and tex", "Finish"],
    groups: [
      { key: "colour", label: "Thread shade", display: "swatches", required: true, choices: threadShades },
      {
        key: "size",
        label: "Thread size",
        display: "select",
        required: true,
        choices: [
          { value: "epic-36", label: "Epic 36 (Tex 80), heavy seams" },
          { value: "epic-80", label: "Epic 80 (Tex 40), general sewing" },
          { value: "epic-120", label: "Epic 120 (Tex 27), light fabrics" },
          { value: "epic-180", label: "Epic 180 (Tex 18), fine fabrics" },
        ],
      },
      {
        key: "putUp",
        label: "Cone length",
        display: "select",
        required: true,
        choices: [
          { value: "1000m", label: "1,000 m cone" },
          { value: "2500m", label: "2,500 m cone", extra: 1.8 },
          { value: "5000m", label: "5,000 m cone", extra: 3.4 },
        ],
      },
    ],
  },
  velcro: {
    title: "Step 1 – Hook and loop",
    specs: ["Backing", "Material", "Closure strength"],
    groups: [
      {
        key: "style",
        label: "Side",
        display: "cards",
        required: true,
        choices: [
          { value: "pair", label: "Hook and loop", note: "Both sides, same length", extra: 0.4 },
          { value: "hook", label: "Hook only", note: "The rough side" },
          { value: "loop", label: "Loop only", note: "The soft side" },
        ],
      },
      { key: "colour", label: "Colour", display: "swatches", required: true, choices: hookAndLoopColours },
      { key: "size", label: "Width", display: "select", required: true, choices: widths([[16, 0], [20, 0.06], [25, 0.12], [38, 0.3], [50, 0.48], [100, 1.2]]) },
      {
        key: "putUp",
        label: "Supplied as",
        display: "select",
        required: true,
        choices: [
          { value: "cut", label: "Cut to length" },
          { value: "roll-25", label: "25 m roll" },
        ],
      },
    ],
  },
  ribbons: {
    title: "Step 1 – Ribbon",
    specs: ["Weave", "Material", "Edge"],
    groups: [
      { key: "colour", label: "Ribbon colour", display: "swatches", required: true, choices: ribbonColours },
      { key: "size", label: "Width", display: "select", required: true, choices: widths([[3, 0], [6, 0.03], [10, 0.06], [15, 0.1], [25, 0.18], [38, 0.3]]) },
      {
        key: "putUp",
        label: "Supplied as",
        display: "select",
        required: true,
        choices: [
          { value: "cut", label: "Cut to length" },
          { value: "reel-25", label: "25 m reel" },
          { value: "reel-50", label: "50 m reel" },
        ],
      },
    ],
  },
  "master-colour-cards": {
    title: "Step 1 – Colour card",
    specs: ["Shades on the card", "Format"],
    groups: [
      {
        key: "style",
        label: "Card",
        display: "cards",
        required: true,
        choices: [
          { value: "full", label: "Full card", note: "Every stock shade" },
          { value: "core", label: "Core shades", note: "The 60 most ordered" },
        ],
      },
    ],
  },
  default: {
    title: "Step 1 – Options",
    specs: ["Material", "Size"],
    groups: [
      { key: "colour", label: "Colour", display: "swatches", required: true, choices: ribbonColours.slice(0, 6) },
      { key: "size", label: "Size", display: "select", required: true, choices: [] },
      { key: "putUp", label: "Supplied as", display: "select", required: false, choices: [] },
    ],
  },
};

export const presetFor = (categorySlug: string): OptionPreset => optionPresets[categorySlug] ?? optionPresets.default;

// Extra rows offered for the Specifications tab of a new zip
export const ZIP_SPECS = ["Tape", "Teeth", "Finish"];

// Where each kind of choice is kept in the basket
export const CHOICE_KEYS: ChoiceGroup["key"][] = ["colour", "size", "style", "putUp"];
