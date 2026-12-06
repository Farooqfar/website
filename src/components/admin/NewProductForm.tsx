"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AdminLinkButton, Card, PageHeader, buttonStyles, money, table } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, Toggle, ToggleRow, inputClass, useAdminAction } from "@/components/admin/AdminForm";
import type { LibraryImage } from "@/components/admin/ImageField";
import { PhotoList } from "@/components/admin/PhotoList";
import ChoicePicker, { defaultChoices } from "@/components/product/ChoicePicker";
import Icon from "@/components/ui/Icon";
import { presetFor, ZIP_SPECS, zipColours } from "@/config/product-options";
import type { ChoiceGroup, ColourOption, PriceUnit, ProductChoices } from "@/lib/catalog/types";
import type { NewProductInput } from "@/lib/forms/admin-schemas";
import type { Selection } from "@/lib/session/types";
import type { PriceListInfo } from "@/lib/store/types";
import { toast } from "@/lib/ui/toast";

export type NewProductCategory = {
  slug: string;
  name: string;
  hidden: boolean;
  collections: { slug: string; name: string; hidden: boolean }[];
};

type Props = {
  categories: NewProductCategory[];
  library: LibraryImage[];
  lists: PriceListInfo[];
  defaults: { lowStock: number };
  start: { category: string; collection: string };
  canChange: boolean;
};

const UNITS: { value: PriceUnit; label: string }[] = [
  { value: "metre", label: "Per metre" },
  { value: "each", label: "Each" },
  { value: "pack", label: "Per pack" },
  { value: "cone", label: "Per cone" },
  { value: "card", label: "Per card" },
  { value: "roll", label: "Per roll" },
];

// What a new product in each category usually starts with
const starters: Record<string, { brand: string; unit: PriceUnit; madeToOrder: boolean; minOrder: number }> = {
  "ykk-zips": { brand: "YKK", unit: "metre", madeToOrder: true, minOrder: 10 },
  "coats-threads": { brand: "Coats", unit: "cone", madeToOrder: false, minOrder: 1 },
  velcro: { brand: "VELCRO® Brand", unit: "metre", madeToOrder: false, minOrder: 1 },
  ribbons: { brand: "A&N", unit: "metre", madeToOrder: false, minOrder: 5 },
  "master-colour-cards": { brand: "YKK", unit: "card", madeToOrder: false, minOrder: 1 },
};
// The name field's hint, so it reads like a product of that range
const nameHints: Record<string, string> = {
  "ykk-zips": "YKK Metal Nickel Slider And Teeth, No. 5",
  "coats-threads": "Coats Epic 120 thread, 5,000 m cone",
  velcro: "VELCRO® Brand stick-on tape, 25 mm",
  ribbons: "Grosgrain ribbon, 16 mm",
  "master-colour-cards": "YKK Vislon colour card",
};
const starterFor = (slug: string) => starters[slug] ?? { brand: "A&N", unit: "metre" as PriceUnit, madeToOrder: false, minOrder: 1 };

const num = (s: string) => {
  const n = Number(String(s).replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const codeOf = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);

type ChoiceRow = { value: string; label: string; hex?: string; note?: string; extra: string; on: boolean };
type GroupRow = Omit<ChoiceGroup, "choices"> & { enabled: boolean; choices: ChoiceRow[]; draft: { label: string; code: string; hex: string; extra: string } };

const groupsFor = (category: string): GroupRow[] =>
  presetFor(category).groups.map((g) => ({
    ...g,
    enabled: g.choices.length > 0 || g.required,
    choices: g.choices.map((c) => ({ ...c, extra: c.extra ? c.extra.toFixed(2) : "", on: true })),
    draft: { label: "", code: "", hex: "#8a8f98", extra: "" },
  }));

const skuFrom = (brand: string, name: string) =>
  [brand.replace(/[^A-Za-z]/g, "").slice(0, 3), ...name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 3).map((w) => w.replace(/[^A-Za-z0-9]/g, "").slice(0, 4))]
    .filter(Boolean)
    .join("-")
    .toUpperCase();

// "Add product" from the admin. The form starts from the category's own
// choices (thread shade and size, hook and loop side and width, ribbon
// width and reel, zip tape colours) and shows them as the product page
// will. Saving adds the product to the shop at once, or as a draft.
export default function NewProductForm({ categories, library, lists, defaults, start, canChange }: Props) {
  const router = useRouter();
  const firstCategory = categories.find((c) => c.slug === start.category) ?? categories[0];
  const starter = starterFor(firstCategory?.slug ?? "");
  const [form, setForm] = useState({
    name: "",
    brand: starter.brand,
    sku: "",
    skuTouched: false,
    unit: starter.unit,
    description: "",
    category: firstCategory?.slug ?? "",
    collection: firstCategory?.collections.find((c) => c.slug === start.collection)?.slug ?? firstCategory?.collections[0]?.slug ?? "",
    images: [] as string[],
    tiers: [
      { min: "1", price: "" },
      { min: "10", price: "" },
      { min: "50", price: "" },
      { min: "100", price: "" },
    ],
    madeToOrder: starter.madeToOrder,
    leadFrom: "3",
    leadTo: "4",
    minOrder: String(starter.minOrder),
    stock: "0",
    lowStock: String(defaults.lowStock),
    status: "live" as "live" | "draft",
    retail: true,
    trade: true,
    quotes: true,
    tags: "",
  });
  const [stepTitle, setStepTitle] = useState(presetFor(form.category).title);
  const [groups, setGroups] = useState<GroupRow[]>(() => groupsFor(form.category));
  const [colours, setColours] = useState<(ColourOption & { on: boolean })[]>(() => zipColours.map((c, i) => ({ ...c, on: i < 5 })));
  const [colourDraft, setColourDraft] = useState({ code: "", name: "", hex: "#8a8f98" });
  const [specs, setSpecs] = useState(() => (form.category === "ykk-zips" ? ZIP_SPECS : presetFor(form.category).specs).map((label) => ({ label, value: "" })));
  const [preview, setPreview] = useState<Selection>({});

  const act = useAdminAction<NewProductInput, { ok: true; slug: string }>("POST", "/api/admin/products", { refresh: false });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const category = categories.find((c) => c.slug === form.category);
  const isZip = form.category === "ykk-zips";
  const trade = lists.filter((l) => l.discount > 0);
  const sku = form.skuTouched ? form.sku : skuFrom(form.brand, form.name);
  const unitWord = form.unit === "metre" ? "m" : "units";

  const pickCategory = (slug: string) => {
    const next = categories.find((c) => c.slug === slug);
    const s = starterFor(slug);
    set({ category: slug, collection: next?.collections[0]?.slug ?? "", brand: s.brand, unit: s.unit, madeToOrder: s.madeToOrder, minOrder: String(s.minOrder) });
    setGroups(groupsFor(slug));
    setStepTitle(presetFor(slug).title);
    setSpecs((slug === "ykk-zips" ? ZIP_SPECS : presetFor(slug).specs).map((label) => ({ label, value: "" })));
    setPreview({});
  };

  // The choices as the product page will show them
  const choices: ProductChoices | null = useMemo(() => {
    if (isZip) return null;
    const list = groups
      .filter((g) => g.enabled)
      .map((g) => ({
        key: g.key,
        label: g.label.trim() || "Option",
        display: g.display,
        required: g.required,
        choices: g.choices
          .filter((c) => c.on)
          .map((c) => ({ value: c.value, label: c.label, ...(c.hex ? { hex: c.hex } : {}), ...(c.note ? { note: c.note } : {}), ...(num(c.extra) > 0 ? { extra: num(c.extra) } : {}) })),
      }))
      .filter((g) => g.choices.length > 0);
    return list.length ? { title: stepTitle.trim() || "Step 1 – Options", groups: list } : null;
  }, [groups, isZip, stepTitle]);

  const updateGroup = (i: number, patch: Partial<GroupRow>) => setGroups((list) => list.map((g, j) => (j === i ? { ...g, ...patch } : g)));

  const submit = () => {
    if (!form.images.length) {
      toast.error("Add at least one photo");
      return;
    }
    act.run(
      {
        name: form.name,
        sku,
        brand: form.brand,
        collectionSlug: form.collection,
        unit: form.unit,
        description: form.description,
        images: form.images,
        tiers: form.tiers.map((t) => ({ min: Math.max(1, Math.round(num(t.min))), max: null, price: num(t.price) })),
        madeToOrder: form.madeToOrder,
        leadTimeWeeks: [Math.max(0, Math.round(num(form.leadFrom))), Math.max(0, Math.round(num(form.leadTo)))],
        minOrder: Math.max(1, Math.round(num(form.minOrder))),
        colourLabel: isZip ? (colours.filter((c) => c.on).map((c) => `${c.code} ${c.name}`)[0] ?? "") : "",
        specifications: specs.filter((s) => s.label.trim() && s.value.trim()),
        zipColours: isZip ? colours.filter((c) => c.on).map(({ code, name, hex }) => ({ code, name, hex })) : [],
        choices,
        status: form.status,
        retail: form.retail,
        trade: form.trade,
        quotes: form.quotes,
        stock: Math.max(0, Math.round(num(form.stock))),
        lowStock: Math.max(0, Math.round(num(form.lowStock))),
        tags: form.tags,
      },
      {
        onSuccess: (r) => {
          const hiddenIn = category?.hidden ? category.name : category?.collections.find((c) => c.slug === form.collection)?.hidden ? "its sub-category" : null;
          if (form.status === "draft") toast.success(`${form.name} saved as a draft`);
          else if (hiddenIn) toast.success(`${form.name} added. It shows on the shop once ${hiddenIn} is shown`);
          else toast.success(`${form.name} is on the shop now`, { label: "View it", href: `/products/${r.slug}` });
          router.push(`/admin/products/${r.slug}`);
        },
        onError: () => toast.error("Check the highlighted fields"),
      },
    );
  };

  const choiceError = act.errors.choices?.[0] ?? groups.map((g) => act.errors[`choices.${g.key}`]?.[0]).find(Boolean);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <PageHeader
        breadcrumb={{ label: "Products", href: "/admin/products" }}
        title="Add product"
        text={category ? `In ${category.name}${category.hidden ? " (hidden from the shop)" : ""}` : "Pick a category"}
        actions={
          <>
            <AdminLinkButton href="/admin/products">Cancel</AdminLinkButton>
            {canChange && (
              <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
                {act.isPending ? "Adding…" : form.status === "draft" ? "Save as draft" : "Add product"}
              </button>
            )}
          </>
        }
      />

      <fieldset disabled={!canChange} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card title="Product details">
            <div className="grid gap-4">
              <Field label="Name" value={form.name} onChange={(e) => set({ name: e.target.value })} error={act.errors.name?.[0]} placeholder={nameHints[form.category] ?? "Product name, as customers will search for it"} required maxLength={160} />
              <TextAreaField label="Description" rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} error={act.errors.description?.[0]} hint="Leave a blank line between paragraphs. Empty: the shop writes one from the sub-category" />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Brand" value={form.brand} onChange={(e) => set({ brand: e.target.value })} error={act.errors.brand?.[0]} required maxLength={60} />
                <Field label="SKU" value={sku} onChange={(e) => set({ sku: e.target.value.toUpperCase(), skuTouched: true })} error={act.errors.sku?.[0]} hint={form.skuTouched ? "Letters, numbers and dashes" : "Made from the brand and name. Type to change it"} required maxLength={40} />
                <SelectInput label="Sold" value={form.unit} onChange={(e) => set({ unit: e.target.value as PriceUnit })} options={UNITS} />
              </div>
            </div>
          </Card>

          <Card title="Category" text="Where the product shows on the shop" action={<Link href="/admin/categories" className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">Manage categories</Link>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectInput label="Category" value={form.category} onChange={(e) => pickCategory(e.target.value)} options={categories.map((c) => ({ value: c.slug, label: `${c.name}${c.hidden ? " (hidden)" : ""}` }))} />
              {category?.collections.length ? (
                <SelectInput
                  label="Sub-category"
                  value={form.collection}
                  onChange={(e) => set({ collection: e.target.value })}
                  options={category.collections.map((c) => ({ value: c.slug, label: `${c.name}${c.hidden ? " (hidden)" : ""}` }))}
                  error={act.errors.collectionSlug?.[0]}
                />
              ) : (
                <div>
                  <p className="mb-1.5 text-xs/4 font-medium text-navy">Sub-category</p>
                  <p className="border border-dashed border-[#c3ccd7] px-3 py-2.5 text-xs/5 text-muted">
                    This category has no sub-categories yet.{" "}
                    <Link href={`/admin/categories/${form.category}`} className="font-medium text-navy underline">
                      Add one first
                    </Link>
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card title="Photos" text="The first photo is the main one: product cards, the basket and the top of the gallery">
            <PhotoList value={form.images} onChange={(images) => set({ images })} library={library} error={act.errors.images?.[0]} />
          </Card>

          {isZip ? (
            <Card title="Tape colours" text="The swatches under Step 1 – Zip. Width of teeth, roll length, sliders and stoppers use the standard zip choices">
              <ul className="flex flex-wrap gap-2.5" aria-label="Tape colours">
                {colours.map((c, i) => (
                  <li key={c.code}>
                    <button
                      type="button"
                      aria-pressed={c.on}
                      onClick={() => setColours((list) => list.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))}
                      className={`flex items-center gap-2 border py-1.5 pr-3 pl-1.5 text-xs transition-colors ${c.on ? "border-navy bg-[#f3f6fa] text-ink" : "border-[#e2e6ec] text-muted hover:border-[#9aa6b6]"}`}
                    >
                      <span aria-hidden="true" className="size-6 border border-black/10" style={{ background: c.hex }} />
                      {c.code} {c.name}
                      {c.on && <Icon name="check" size={14} className="text-navy" />}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-4 grid gap-3 border-t border-[#eef1f5] pt-4 sm:grid-cols-[90px_minmax(0,1fr)_56px_auto] sm:items-end">
                <Field label="Code" value={colourDraft.code} onChange={(e) => setColourDraft((d) => ({ ...d, code: e.target.value.slice(0, 12) }))} placeholder="519" />
                <Field label="Colour name" value={colourDraft.name} onChange={(e) => setColourDraft((d) => ({ ...d, name: e.target.value.slice(0, 40) }))} placeholder="Scarlet" />
                <label className="block">
                  <span className="mb-1.5 block text-xs/4 font-medium text-navy">Swatch</span>
                  <input type="color" value={colourDraft.hex} onChange={(e) => setColourDraft((d) => ({ ...d, hex: e.target.value }))} className="h-10 w-full cursor-pointer border border-[#d5dbe3] bg-white p-1" />
                </label>
                <button
                  type="button"
                  disabled={!colourDraft.code.trim() || !colourDraft.name.trim() || colours.some((c) => c.code === colourDraft.code.trim())}
                  onClick={() => {
                    setColours((list) => [...list, { code: colourDraft.code.trim(), name: colourDraft.name.trim(), hex: colourDraft.hex, on: true }]);
                    setColourDraft({ code: "", name: "", hex: "#8a8f98" });
                  }}
                  className={buttonStyles.secondary}
                >
                  <Icon name="plus" size={16} />
                  Add colour
                </button>
              </div>
              {act.errors.zipColours && <p className="mt-2 text-xs text-red-700">{act.errors.zipColours[0]}</p>}
            </Card>
          ) : (
            <Card title="Choices on the product page" text="Tick what this product comes in. Extra adds to the unit price, before any trade discount">
              <Field label="Step title" value={stepTitle} onChange={(e) => setStepTitle(e.target.value)} maxLength={40} className="max-w-sm" />
              <div className="mt-5 space-y-5">
                {groups.map((g, gi) => (
                  <section key={g.key} aria-label={g.label} className="border border-[#e2e6ec]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1f5] bg-[#fafbfc] px-4 py-3">
                      <div className="flex min-w-0 flex-wrap items-center gap-3">
                        <Toggle checked={g.enabled} onChange={(on) => updateGroup(gi, { enabled: on })} label={`Ask for ${g.label.toLowerCase()}`} />
                        <input value={g.label} onChange={(e) => updateGroup(gi, { label: e.target.value.slice(0, 40) })} aria-label="Choice name" className={`${inputClass} h-8 w-44 font-medium`} />
                        <span className="text-[11px] text-muted">{g.display === "swatches" ? "Colour swatches" : g.display === "cards" ? "Cards" : "Drop-down"}</span>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-body">
                        <input type="checkbox" checked={g.required} onChange={(e) => updateGroup(gi, { required: e.target.checked })} className="size-4 accent-[var(--color-navy)]" />
                        Must choose
                      </label>
                    </div>
                    {g.enabled && (
                      <div className="px-4 py-3">
                        {g.choices.length > 0 ? (
                          <table className="w-full border-collapse text-left text-[13px]/5">
                            <thead className="sr-only">
                              <tr>
                                <th>Offer</th>
                                <th>Choice</th>
                                <th>Extra per unit</th>
                              </tr>
                            </thead>
                            <tbody>
                              {g.choices.map((c, ci) => (
                                <tr key={c.value} className="border-b border-[#f1f3f6] last:border-0">
                                  <td className="w-8 py-2">
                                    <input
                                      type="checkbox"
                                      checked={c.on}
                                      aria-label={`Offer ${c.label}`}
                                      onChange={(e) => updateGroup(gi, { choices: g.choices.map((x, j) => (j === ci ? { ...x, on: e.target.checked } : x)) })}
                                      className="size-4 accent-[var(--color-navy)]"
                                    />
                                  </td>
                                  <td className="py-2 text-[13px]">
                                    <span className={`flex items-center gap-2.5 ${c.on ? "text-ink" : "text-muted line-through"}`}>
                                      {c.hex && <span aria-hidden="true" className="size-5 shrink-0 border border-black/10" style={{ background: c.hex }} />}
                                      <span className="min-w-0">
                                        {g.key === "colour" && <span className="mr-2 text-muted">{c.value}</span>}
                                        {c.label}
                                        {c.note && <span className="block text-xs text-muted">{c.note}</span>}
                                      </span>
                                    </span>
                                  </td>
                                  <td className="w-32 py-2 text-right">
                                    <span className="relative ml-auto block w-24">
                                      <span className="pointer-events-none absolute inset-y-0 left-2.5 grid place-items-center text-xs text-muted">+£</span>
                                      <input
                                        value={c.extra}
                                        onChange={(e) => updateGroup(gi, { choices: g.choices.map((x, j) => (j === ci ? { ...x, extra: e.target.value } : x)) })}
                                        inputMode="decimal"
                                        placeholder="0.00"
                                        aria-label={`Extra per unit for ${c.label}`}
                                        className={`${inputClass} h-8 pl-7 text-right tabular-nums`}
                                      />
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <p className="py-1 text-xs text-muted">No choices yet. Add the first one below.</p>
                        )}
                        <div className={`mt-3 grid gap-2 ${g.key === "colour" ? "sm:grid-cols-[100px_minmax(0,1fr)_48px_auto]" : "sm:grid-cols-[minmax(0,1fr)_110px_auto]"} sm:items-center`}>
                          {g.key === "colour" && (
                            <input value={g.draft.code} onChange={(e) => updateGroup(gi, { draft: { ...g.draft, code: e.target.value.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 12) } })} placeholder="Code" aria-label="New colour code" className={`${inputClass} h-9`} />
                          )}
                          <input value={g.draft.label} onChange={(e) => updateGroup(gi, { draft: { ...g.draft, label: e.target.value.slice(0, 60) } })} placeholder={g.key === "colour" ? "Colour name" : g.key === "size" ? "e.g. 32 mm" : g.key === "style" ? "e.g. Hook only" : "e.g. 100 m roll"} aria-label={`New ${g.label.toLowerCase()}`} className={`${inputClass} h-9`} />
                          {g.key === "colour" ? (
                            <input type="color" value={g.draft.hex} onChange={(e) => updateGroup(gi, { draft: { ...g.draft, hex: e.target.value } })} aria-label="New colour swatch" className="h-9 w-full cursor-pointer border border-[#d5dbe3] bg-white p-1" />
                          ) : (
                            <input value={g.draft.extra} onChange={(e) => updateGroup(gi, { draft: { ...g.draft, extra: e.target.value } })} inputMode="decimal" placeholder="+£ extra" aria-label="Extra per unit" className={`${inputClass} h-9 text-right`} />
                          )}
                          <button
                            type="button"
                            disabled={!g.draft.label.trim() || (g.key === "colour" && !g.draft.code.trim())}
                            onClick={() => {
                              const value = g.key === "colour" ? g.draft.code.trim() : codeOf(g.draft.label) || `choice-${g.choices.length + 1}`;
                              if (g.choices.some((c) => c.value.toLowerCase() === value.toLowerCase())) {
                                toast.error("That choice is already on the list");
                                return;
                              }
                              updateGroup(gi, {
                                choices: [...g.choices, { value, label: g.draft.label.trim(), ...(g.key === "colour" ? { hex: g.draft.hex } : {}), extra: g.draft.extra, on: true }],
                                draft: { label: "", code: "", hex: g.draft.hex, extra: "" },
                              });
                            }}
                            className="inline-flex h-9 items-center justify-center gap-1.5 border border-[#d5dbe3] bg-white px-3 text-xs font-medium text-navy hover:border-navy disabled:opacity-50"
                          >
                            <Icon name="plus" size={14} />
                            Add
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                ))}
              </div>
              {choiceError && <p className="mt-3 text-xs text-red-700">{choiceError}</p>}
            </Card>
          )}

          <Card title="Quantity pricing" text="Per unit, excluding VAT. Trade prices follow each customer's price list">
            <div className="relative -mx-5 overflow-x-auto">
              <table className={`${table.table} min-w-[520px]`}>
                <thead>
                  <tr>
                    <th className={table.th}>Quantity from</th>
                    <th className={`${table.th} text-right`}>Retail</th>
                    {trade.map((l) => (
                      <th key={l.id} className={`${table.th} text-right`}>
                        {l.name}
                      </th>
                    ))}
                    <th className={`${table.th} w-10`}>
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {form.tiers.map((t, i) => (
                    <tr key={i}>
                      <td className={table.td}>
                        <input value={t.min} onChange={(e) => set({ tiers: form.tiers.map((x, j) => (j === i ? { ...x, min: e.target.value } : x)) })} disabled={i === 0} inputMode="numeric" aria-label={`Tier ${i + 1} starts at`} className={`${inputClass} h-9 w-24 tabular-nums`} />
                      </td>
                      <td className={`${table.td} text-right`}>
                        <span className="relative ml-auto block w-24">
                          <span className="pointer-events-none absolute inset-y-0 left-2.5 grid place-items-center text-xs text-muted">£</span>
                          <input value={t.price} onChange={(e) => set({ tiers: form.tiers.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)) })} inputMode="decimal" placeholder="0.00" aria-label={`Retail price from ${t.min}`} className={`${inputClass} h-9 pl-6 text-right tabular-nums`} />
                        </span>
                      </td>
                      {trade.map((l) => (
                        <td key={l.id} className={`${table.td} ${table.num} text-body`}>
                          {num(t.price) ? money(Math.round(num(t.price) * (1 - l.discount) * 100) / 100) : "–"}
                        </td>
                      ))}
                      <td className={`${table.td} text-right`}>
                        {i > 0 && (
                          <button type="button" onClick={() => set({ tiers: form.tiers.filter((_, j) => j !== i) })} aria-label={`Remove the tier from ${t.min}`} className="grid size-8 place-items-center text-muted hover:text-red-700">
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {act.errors.tiers && <p className="mt-3 text-xs text-red-700">{act.errors.tiers[0]}</p>}
            {form.tiers.length < 10 && (
              <button
                type="button"
                onClick={() => set({ tiers: [...form.tiers, { min: String(Math.max(1, num(form.tiers[form.tiers.length - 1]?.min ?? "1")) * 5), price: num(form.tiers[form.tiers.length - 1]?.price ?? "0") ? (num(form.tiers[form.tiers.length - 1].price) * 0.9).toFixed(2) : "" }] })}
                className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-navy hover:underline"
              >
                <Icon name="plus" size={16} />
                Add tier
              </button>
            )}
          </Card>

          <Card title="Specifications" text="Rows on the Specifications tab. Brand, range, unit and minimum order are added for you">
            <div className="grid gap-2.5">
              {specs.map((s, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_32px] items-center gap-2">
                  <input value={s.label} onChange={(e) => setSpecs((list) => list.map((x, j) => (j === i ? { ...x, label: e.target.value.slice(0, 40) } : x)))} aria-label={`Specification ${i + 1} name`} placeholder="Name" className={`${inputClass} h-9`} />
                  <input value={s.value} onChange={(e) => setSpecs((list) => list.map((x, j) => (j === i ? { ...x, value: e.target.value.slice(0, 120) } : x)))} aria-label={`${s.label || `Specification ${i + 1}`} value`} placeholder="Value (leave empty to skip)" className={`${inputClass} h-9`} />
                  <button type="button" onClick={() => setSpecs((list) => list.filter((_, j) => j !== i))} aria-label={`Remove ${s.label || "this row"}`} className="grid size-8 place-items-center text-muted hover:text-red-700">
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
            {specs.length < 12 && (
              <button type="button" onClick={() => setSpecs((list) => [...list, { label: "", value: "" }])} className="mt-3 inline-flex items-center gap-2 text-[13px] font-medium text-navy hover:underline">
                <Icon name="plus" size={16} />
                Add row
              </button>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status and visibility">
            <div className="grid gap-5">
              <SelectInput
                label="Status"
                value={form.status}
                onChange={(e) => set({ status: e.target.value as "live" | "draft" })}
                options={[
                  { value: "live", label: "Live on the store" },
                  { value: "draft", label: "Draft, hidden from the store" },
                ]}
              />
              <ToggleRow label="Retail customers" note="Shown with retail prices" checked={form.retail} onChange={(v) => set({ retail: v })} />
              <ToggleRow label="Trade customers" note="Shown with each account's price list" checked={form.trade} onChange={(v) => set({ trade: v })} />
              <ToggleRow label="Quote requests" note="Trade customers can ask for a price on large quantities" checked={form.quotes} onChange={(v) => set({ quotes: v })} />
              {act.errors.channels && <p className="text-xs text-red-700">{act.errors.channels[0]}</p>}
            </div>
          </Card>

          <Card title="Stock and ordering">
            <div className="grid gap-4">
              <ToggleRow label="Made to order" note={form.madeToOrder ? "Not stocked. Shows the lead time" : "Sent from stock the next working day"} checked={form.madeToOrder} onChange={(v) => set({ madeToOrder: v })} />
              {form.madeToOrder ? (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Lead time from" suffix="weeks" inputMode="numeric" value={form.leadFrom} onChange={(e) => set({ leadFrom: e.target.value })} error={act.errors.leadTimeWeeks?.[0]} />
                  <Field label="To" suffix="weeks" inputMode="numeric" value={form.leadTo} onChange={(e) => set({ leadTo: e.target.value })} />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="In stock" suffix={unitWord} inputMode="numeric" value={form.stock} onChange={(e) => set({ stock: e.target.value })} error={act.errors.stock?.[0]} />
                  <Field label="Low stock alert" suffix={unitWord} inputMode="numeric" value={form.lowStock} onChange={(e) => set({ lowStock: e.target.value })} error={act.errors.lowStock?.[0]} />
                </div>
              )}
              <Field label="Minimum order" suffix={unitWord} inputMode="numeric" value={form.minOrder} onChange={(e) => set({ minOrder: e.target.value })} error={act.errors.minOrder?.[0]} />
            </div>
          </Card>

          <Card title="Search">
            <Field label="Search tags" value={form.tags} onChange={(e) => set({ tags: e.target.value })} error={act.errors.tags?.[0]} hint="Separate with commas. Shoppers find the product by these words" />
          </Card>

          {choices && (
            <Card title="On the product page" text="Try the choices as a shopper will see them">
              <div className="-mt-6 text-left">
                <ChoicePicker
                  choices={choices}
                  selection={{ ...defaultChoices(choices), ...preview }}
                  errors={{}}
                  onChange={(key, value) => setPreview((p) => ({ ...p, [key]: value }))}
                  extraLabel={(n) => `+${money(n)}`}
                />
              </div>
            </Card>
          )}
        </div>
      </fieldset>
    </form>
  );
}
