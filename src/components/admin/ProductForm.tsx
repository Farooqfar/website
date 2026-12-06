"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AdminLinkButton, ArrowLink, Card, PageHeader, StatusDot, buttonStyles, money, table } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, Toggle, ToggleRow, inputClass, useAdminAction } from "@/components/admin/AdminForm";
import Icon from "@/components/ui/Icon";
import type { ColourOption, PriceTier, PriceUnit } from "@/lib/catalog/types";
import type { ProductInput } from "@/lib/forms/admin-schemas";
import type { PriceListInfo } from "@/lib/store/types";

export type ProductFormData = {
  slug: string;
  sku: string;
  brand: string;
  category: string;
  collection: string;
  unit: PriceUnit;
  madeToOrder: boolean;
  colours: ColourOption[];
  // Every combination a customer can order (colours x sizes x ...)
  variants: number;
  values: {
    name: string;
    description: string;
    status: "live" | "draft";
    retail: boolean;
    trade: boolean;
    quotes: boolean;
    stock: number;
    lowStock: number;
    minOrder: number;
    tags: string;
    seoTitle: string;
    seoDescription: string;
    hiddenColours: string[];
    tiers: PriceTier[];
  };
  reserved: number;
  defaultMoq: number;
  updated: string | null;
};

const num = (s: string) => {
  const n = Number(String(s).replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const toForm = (v: ProductFormData["values"]) => ({
  ...v,
  stock: String(v.stock),
  lowStock: String(v.lowStock),
  minOrder: String(v.minOrder),
  tiers: v.tiers.map((t) => ({ min: String(t.min), price: t.price.toFixed(2) })),
});

// The product editor from the admin design. Saving writes an edit on top of
// the catalogue: the product page, lists, search, basket and checkout use
// the new details on their next request.
export default function ProductForm({ product, lists, canChange, media }: { product: ProductFormData; lists: PriceListInfo[]; canChange: boolean; media: ReactNode }) {
  const initial = useMemo(() => toForm(product.values), [product.values]);
  const [form, setForm] = useState(initial);
  const [seoOpen, setSeoOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const act = useAdminAction<ProductInput>("PATCH", `/api/admin/products/${product.slug}`, {
    success: form.status === "draft" ? "Saved as a draft. It's hidden from the store." : "Saved. The store shows the changes now.",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const stock = num(form.stock);
  const trade = lists.filter((l) => l.discount > 0);
  const first = num(form.tiers[0]?.price ?? "0");
  const colours = showAll ? product.colours : product.colours.slice(0, 8);
  const seoTitle = form.seoTitle || `${form.name} | A&N Trimmings`;
  const seoDescription = form.seoDescription || form.description.split("\n")[0].slice(0, 160);

  const submit = () =>
    act.run({
      name: form.name,
      description: form.description,
      status: form.status,
      retail: form.retail,
      trade: form.trade,
      quotes: form.quotes,
      stock: Math.max(0, Math.round(stock)),
      lowStock: Math.max(0, Math.round(num(form.lowStock))),
      minOrder: Math.max(1, Math.round(num(form.minOrder))),
      tags: form.tags,
      seoTitle: form.seoTitle,
      seoDescription: form.seoDescription,
      hiddenColours: form.hiddenColours,
      tiers: form.tiers.map((t) => ({ min: Math.max(1, Math.round(num(t.min))), max: null, price: num(t.price) })),
    });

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
        title={form.name || "Untitled product"}
        badge={
          <span className="inline-flex h-7 items-center border border-[#d5dbe3] px-2.5">
            <StatusDot tone={product.values.status === "draft" ? "grey" : "green"}>{product.values.status === "draft" ? "Draft" : "Live"}</StatusDot>
          </span>
        }
        text={`${product.category}, ${product.variants} variant${product.variants === 1 ? "" : "s"}${product.updated ? `, ${product.updated}` : ""}`}
        actions={
          <>
            {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
            {dirty && (
              <button type="button" onClick={() => setForm(initial)} className={buttonStyles.secondary}>
                Discard
              </button>
            )}
            <AdminLinkButton href={`/products/${product.slug}`} icon="eye" external>
              Preview on store
            </AdminLinkButton>
            {canChange && (
              <button type="submit" disabled={act.isPending || !dirty} className={buttonStyles.primary}>
                {act.isPending ? "Saving…" : "Save changes"}
              </button>
            )}
          </>
        }
      />

      <fieldset disabled={!canChange} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          <Card title="Product details">
            <div className="grid gap-4">
              <Field label="Name" value={form.name} onChange={(e) => set({ name: e.target.value })} error={act.errors.name?.[0]} />
              <TextAreaField label="Description" rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} error={act.errors.description?.[0]} hint="Leave a blank line between paragraphs" />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Category" value={product.category} readOnly disabled />
                <Field label="Brand" value={product.brand} readOnly disabled />
                <Field label="SKU" value={product.sku} readOnly disabled />
              </div>
            </div>
          </Card>

          {media}

          {product.colours.length > 0 && (
            <Card title="Variants" text={`Showing ${colours.length} of ${product.colours.length}. Switch a colour off to take it off the store.`} flush>
              <div className={table.wrap}>
                <table className={`${table.table} min-w-[480px]`}>
                  <thead>
                    <tr>
                      <th className={table.th}>Colour</th>
                      <th className={table.th}>Code</th>
                      <th className={`${table.th} text-right`}>Retail</th>
                      <th className={`${table.th} text-right`}>Live</th>
                    </tr>
                  </thead>
                  <tbody>
                    {colours.map((c) => {
                      const live = !form.hiddenColours.includes(c.code);
                      return (
                        <tr key={c.code} className={table.row}>
                          <td className={table.td}>
                            <span className="flex items-center gap-3">
                              <span aria-hidden="true" className="size-6 shrink-0 border border-black/10" style={{ background: c.hex }} />
                              <span className={live ? "text-ink" : "text-muted line-through"}>{c.name}</span>
                            </span>
                          </td>
                          <td className={`${table.td} text-muted`}>{c.code}</td>
                          <td className={`${table.td} ${table.num} text-muted`}>{money(first)}</td>
                          <td className={`${table.td} text-right`}>
                            <Toggle
                              checked={live}
                              label={`${c.name} on the store`}
                              onChange={(on) => set({ hiddenColours: on ? form.hiddenColours.filter((x) => x !== c.code) : [...form.hiddenColours, c.code] })}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {product.colours.length > 8 && (
                <div className="px-5 py-4">
                  <button type="button" onClick={() => setShowAll((v) => !v)} className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">
                    {showAll ? "Show fewer" : `View all ${product.colours.length} variants`}
                  </button>
                </div>
              )}
            </Card>
          )}

          <Card title="Quantity pricing" text="Per unit, excluding VAT. Trade prices follow the customer price list" action={<ArrowLink href="/admin/pricing">Edit price lists</ArrowLink>}>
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
                    <th className={`${table.th} w-10`}><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {form.tiers.map((t, i) => (
                    <tr key={i}>
                      <td className={table.td}>
                        <input
                          value={t.min}
                          onChange={(e) => set({ tiers: form.tiers.map((x, j) => (j === i ? { ...x, min: e.target.value } : x)) })}
                          disabled={i === 0}
                          inputMode="numeric"
                          aria-label={`Tier ${i + 1} starts at`}
                          className={`${inputClass} h-9 w-24 tabular-nums`}
                        />
                      </td>
                      <td className={`${table.td} text-right`}>
                        <span className="relative ml-auto block w-24">
                          <span className="pointer-events-none absolute inset-y-0 left-2.5 grid place-items-center text-xs text-muted">£</span>
                          <input
                            value={t.price}
                            onChange={(e) => set({ tiers: form.tiers.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)) })}
                            inputMode="decimal"
                            aria-label={`Retail price from ${t.min}`}
                            className={`${inputClass} h-9 pl-6 text-right tabular-nums`}
                          />
                        </span>
                      </td>
                      {trade.map((l) => (
                        <td key={l.id} className={`${table.td} ${table.num} text-body`}>
                          {money(Math.round(num(t.price) * (1 - l.discount) * 100) / 100)}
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
            <button
              type="button"
              onClick={() => set({ tiers: [...form.tiers, { min: String(Math.max(1, num(form.tiers[form.tiers.length - 1]?.min ?? "1")) * 5), price: (num(form.tiers[form.tiers.length - 1]?.price ?? "0") * 0.9).toFixed(2) }] })}
              className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-navy hover:underline"
            >
              <Icon name="plus" size={16} />
              Add tier
            </button>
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
            </div>
          </Card>

          <Card title="Inventory" text={product.madeToOrder ? "Made to order, not stocked" : `Across all ${product.variants} variant${product.variants === 1 ? "" : "s"}`}>
            {!product.madeToOrder && (
              <dl className="mb-5 space-y-2 text-[13px]/5">
                <div className="flex justify-between">
                  <dt className="text-muted">Reserved for open orders</dt>
                  <dd className="text-ink tabular-nums">{product.reserved.toLocaleString("en-GB")}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Available</dt>
                  <dd className="text-ink tabular-nums">{Math.max(0, stock - product.reserved).toLocaleString("en-GB")}</dd>
                </div>
              </dl>
            )}
            <div className="grid gap-4">
              {!product.madeToOrder && <Field label="In stock" suffix={product.unit === "metre" ? "m" : "units"} inputMode="numeric" value={form.stock} onChange={(e) => set({ stock: e.target.value })} error={act.errors.stock?.[0]} hint="Checkout takes stock off as orders come in" />}
              {!product.madeToOrder && <Field label="Low stock alert" suffix={product.unit === "metre" ? "m" : "units"} inputMode="numeric" value={form.lowStock} onChange={(e) => set({ lowStock: e.target.value })} error={act.errors.lowStock?.[0]} />}
              <Field
                label="Minimum order quantity"
                suffix={product.unit === "metre" ? "m" : "units"}
                inputMode="numeric"
                value={form.minOrder}
                onChange={(e) => set({ minOrder: e.target.value })}
                error={act.errors.minOrder?.[0]}
                hint={num(form.minOrder) === product.defaultMoq ? "Same as the store default" : `Overrides the store default of ${product.defaultMoq}`}
              />
            </div>
          </Card>

          <Card title="Organisation">
            <div className="grid gap-4">
              <Field label="Collection" value={product.collection} readOnly disabled />
              <Field label="Search tags" value={form.tags} onChange={(e) => set({ tags: e.target.value })} error={act.errors.tags?.[0]} hint="Separate with commas. Shoppers find the product by these words." />
            </div>
          </Card>

          <Card
            title="Search engine listing"
            action={
              <button type="button" onClick={() => setSeoOpen((v) => !v)} className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">
                {seoOpen ? "Done" : "Edit"}
              </button>
            }
          >
            <p className="text-[11px] text-muted">/products/{product.slug}</p>
            <p className="mt-1 text-[13px]/5 text-[#1a4fa8]">{seoTitle}</p>
            <p className="mt-1 line-clamp-3 text-xs/5 text-body">{seoDescription}</p>
            {seoOpen && (
              <div className="mt-4 grid gap-4">
                <Field label="Page title" value={form.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} placeholder={`${form.name} | A&N Trimmings`} maxLength={70} hint={`${form.seoTitle.length} of 70 characters`} error={act.errors.seoTitle?.[0]} />
                <TextAreaField label="Description" rows={3} value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} maxLength={170} hint={`${form.seoDescription.length} of 170 characters`} error={act.errors.seoDescription?.[0]} />
              </div>
            )}
          </Card>
        </div>
      </fieldset>
    </form>
  );
}
