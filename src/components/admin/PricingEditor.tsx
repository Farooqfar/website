"use client";

import { useState } from "react";
import { Card, StatusDot, buttonStyles, money, table } from "@/components/admin/AdminUI";
import { Field, SelectInput, inputClass, useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import { toast } from "@/lib/ui/toast";
import type { PriceTier, PriceUnit } from "@/lib/catalog/types";
import type { PricingAction } from "@/lib/forms/admin-schemas";
import type { PriceList, PriceListInfo } from "@/lib/store/types";

type Product = { slug: string; name: string; unit: PriceUnit; tiers: PriceTier[] };
type Agreed = { id: string; customerId: string; customer: string; slug: string; product: string; unit: PriceUnit; price: number; validUntil: string | null };
type CustomerOption = { id: string; name: string };

const pct = (n: number) => `${Math.round(n * 100)}%`;
const num = (s: string) => {
  const n = Number(String(s).replace(/[£,\s%]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const range = (t: { min: number }, next?: { min: number }) => (next ? `${t.min.toLocaleString("en-GB")} to ${(next.min - 1).toLocaleString("en-GB")}` : `${t.min.toLocaleString("en-GB")} and over`);
const longDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "No end date");

// ---------------------------------------------------------------- price lists

export function PriceLists({ lists, counts, canChange }: { lists: PriceListInfo[]; counts: Record<PriceList, number>; canChange: boolean }) {
  const [editing, setEditing] = useState<PriceListInfo | null>(null);
  const [values, setValues] = useState({ note: "", appliesTo: "", discount: "" });
  const act = useAdminAction<PricingAction>("PATCH", "/api/admin/pricing", { success: "Price list saved. Trade prices update across the store." });
  const open = (l: PriceListInfo) => {
    setEditing(l);
    setValues({ note: l.note, appliesTo: l.appliesTo, discount: String(Math.round(l.discount * 100)) });
  };

  return (
    <Card title="Price lists" text="Each customer gets one list, an agreed price wins over the list">
      <div className="relative -mx-5 overflow-x-auto">
        <table className={`${table.table} min-w-[560px]`}>
          <thead>
            <tr>
              <th className={table.th}>Price list</th>
              <th className={table.th}>Applies to</th>
              <th className={table.th}>Rule</th>
              <th className={`${table.th} text-right`}>Customers</th>
              <th className={table.th}>Status</th>
              {canChange && <th className={`${table.th} w-12`}><span className="sr-only">Edit</span></th>}
            </tr>
          </thead>
          <tbody>
            {lists.map((l) => (
              <tr key={l.id} className={table.row}>
                <td className={table.td}>
                  <span className="block font-medium text-ink">{l.name}</span>
                  <span className="block text-xs text-muted">{l.note}</span>
                </td>
                <td className={`${table.td} text-body`}>{l.appliesTo}</td>
                <td className={`${table.td} whitespace-nowrap text-body`}>{l.discount ? `${pct(l.discount)} off retail` : "List price"}</td>
                <td className={`${table.td} ${table.num} text-body`}>{counts[l.id].toLocaleString("en-GB")}</td>
                <td className={table.td}>
                  <StatusDot tone="green">Live</StatusDot>
                </td>
                {canChange && (
                  <td className={`${table.td} text-right`}>
                    <button type="button" onClick={() => open(l)} className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">
                      Edit
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.name ?? "price list"}`} description="The discount applies to every product's retail tier price for customers on this list.">
        {editing && (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              act.run({ action: "list", id: editing.id, note: values.note, appliesTo: values.appliesTo, discount: num(values.discount) / 100 }, { onSuccess: () => setEditing(null) });
            }}
          >
            <Field label="Description" value={values.note} onChange={(e) => setValues((v) => ({ ...v, note: e.target.value }))} error={act.errors.note?.[0]} />
            <Field label="Applies to" value={values.appliesTo} onChange={(e) => setValues((v) => ({ ...v, appliesTo: e.target.value }))} error={act.errors.appliesTo?.[0]} />
            <Field
              label="Discount off retail"
              suffix="%"
              inputMode="decimal"
              value={values.discount}
              onChange={(e) => setValues((v) => ({ ...v, discount: e.target.value }))}
              disabled={editing.id === "retail"}
              error={act.errors.discount?.[0]}
              hint={editing.id === "retail" ? "Retail is the list price" : "Customers on this list see the new prices on their next page"}
            />
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setEditing(null)} className={buttonStyles.secondary}>
                Cancel
              </button>
              <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
                {act.isPending ? "Saving…" : "Save price list"}
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </Card>
  );
}

// ------------------------------------------------------------- order minimums

export function OrderMinimums({ initial, canChange }: { initial: { minOrderValue: number; retailMinOrderValue: number; defaultMoq: number }; canChange: boolean }) {
  const start = { trade: initial.minOrderValue.toFixed(2), retail: initial.retailMinOrderValue.toFixed(2), moq: String(initial.defaultMoq) };
  const [values, setValues] = useState(start);
  const act = useAdminAction<PricingAction>("PATCH", "/api/admin/pricing", { success: "Order minimums saved. Checkout uses them now." });
  const dirty = JSON.stringify(values) !== JSON.stringify(start);
  return (
    <Card title="Order minimums" text="Checked at checkout and on quotes">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          act.run({ action: "minimums", minOrderValue: num(values.trade), retailMinOrderValue: num(values.retail), defaultMoq: Math.max(1, Math.round(num(values.moq))) });
        }}
      >
        <fieldset disabled={!canChange} className="contents">
          <Field label="Minimum order value, trade" prefix="£" inputMode="decimal" value={values.trade} onChange={(e) => setValues((v) => ({ ...v, trade: e.target.value }))} error={act.errors.minOrderValue?.[0]} />
          <Field label="Minimum order value, retail" prefix="£" inputMode="decimal" value={values.retail} onChange={(e) => setValues((v) => ({ ...v, retail: e.target.value }))} error={act.errors.retailMinOrderValue?.[0]} hint={num(values.retail) ? "Before VAT and delivery" : "No minimum for retail shoppers"} />
          <Field label="Default minimum quantity per product" suffix="units" inputMode="numeric" value={values.moq} onChange={(e) => setValues((v) => ({ ...v, moq: e.target.value }))} error={act.errors.defaultMoq?.[0]} hint="Each product can set its own minimum" />
        </fieldset>
        {canChange && (
          <div>
            <button type="submit" disabled={!dirty || act.isPending} className={buttonStyles.small}>
              {act.isPending ? "Saving…" : "Save minimums"}
            </button>
          </div>
        )}
      </form>
    </Card>
  );
}

// ---------------------------------------------------------- quantity tiers

export function TierEditor({ products, lists, canChange }: { products: Product[]; lists: PriceListInfo[]; canChange: boolean }) {
  const [slug, setSlug] = useState(products[0]?.slug ?? "");
  const product = products.find((p) => p.slug === slug) ?? products[0];
  const toRows = (p?: Product) => (p?.tiers ?? []).map((t) => ({ min: String(t.min), price: t.price.toFixed(2) }));
  const [rows, setRows] = useState(() => toRows(product));
  const act = useAdminAction<PricingAction>("PATCH", "/api/admin/pricing", { success: `Tier prices saved for ${product?.name}. The product page shows them now.` });
  const dirty = JSON.stringify(rows) !== JSON.stringify(toRows(product));
  const trade = lists.filter((l) => l.discount > 0);
  const first = num(rows[0]?.price ?? "0");

  if (!product) return null;
  return (
    <Card
      title="Quantity price tiers"
      text={`${product.name}. Prices per ${product.unit}, excluding VAT`}
      action={
        <label className="relative flex h-10 cursor-pointer items-center gap-1.5 border border-[#d5dbe3] bg-white pr-8 pl-3 text-[13px] focus-within:border-navy hover:border-[#9aa6b6]">
          <span className="text-muted">Product</span>
          <select
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setRows(toRows(products.find((p) => p.slug === e.target.value)));
            }}
            className="max-w-56 cursor-pointer appearance-none truncate bg-transparent font-medium text-navy focus:outline-none"
          >
            {products.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" size={14} className="pointer-events-none absolute right-2.5 text-muted" />
        </label>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          act.run({ action: "tiers", slug: product.slug, tiers: rows.map((r) => ({ min: Math.max(1, Math.round(num(r.min))), max: null, price: num(r.price) })) });
        }}
      >
        <div className="relative -mx-5 overflow-x-auto">
          <table className={`${table.table} min-w-[640px]`}>
            <thead>
              <tr>
                <th className={table.th}>Quantity from</th>
                <th className={table.th}>Range</th>
                <th className={`${table.th} text-right`}>Retail</th>
                {trade.map((l) => (
                  <th key={l.id} className={`${table.th} text-right`}>
                    {l.name}
                  </th>
                ))}
                <th className={`${table.th} text-right`}>Saving on retail</th>
                {canChange && <th className={`${table.th} w-10`}><span className="sr-only">Remove</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const price = num(r.price);
                const saving = first ? Math.round(((first - price) / first) * 100) : 0;
                return (
                  <tr key={i}>
                    <td className={table.td}>
                      <input
                        value={r.min}
                        onChange={(e) => setRows((list) => list.map((x, j) => (j === i ? { ...x, min: e.target.value } : x)))}
                        inputMode="numeric"
                        disabled={!canChange || i === 0}
                        aria-label={`Tier ${i + 1} starts at`}
                        className={`${inputClass} h-9 w-24 tabular-nums`}
                      />
                    </td>
                    <td className={`${table.td} whitespace-nowrap text-body`}>{range({ min: num(r.min) }, rows[i + 1] ? { min: num(rows[i + 1].min) } : undefined)}</td>
                    <td className={`${table.td} text-right`}>
                      <span className="relative ml-auto block w-24">
                        <span className="pointer-events-none absolute inset-y-0 left-2.5 grid place-items-center text-xs text-muted">£</span>
                        <input
                          value={r.price}
                          onChange={(e) => setRows((list) => list.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))}
                          inputMode="decimal"
                          disabled={!canChange}
                          aria-label={`Retail price from ${r.min}`}
                          className={`${inputClass} h-9 pl-6 text-right tabular-nums`}
                        />
                      </span>
                    </td>
                    {trade.map((l) => (
                      <td key={l.id} className={`${table.td} ${table.num} text-body`}>
                        {money(Math.round(price * (1 - l.discount) * 100) / 100)}
                      </td>
                    ))}
                    <td className={`${table.td} ${table.num} ${saving > 0 ? "text-[#1f7a4d]" : "text-muted"}`}>{saving > 0 ? `${saving}%` : "None"}</td>
                    {canChange && (
                      <td className={`${table.td} text-right`}>
                        {i > 0 && (
                          <button type="button" onClick={() => setRows((list) => list.filter((_, j) => j !== i))} aria-label={`Remove the tier from ${r.min}`} className="grid size-8 place-items-center text-muted hover:text-red-700">
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {act.errors.tiers && <p className="mt-3 text-xs text-red-700">{act.errors.tiers[0]}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {canChange ? (
            <button
              type="button"
              onClick={() => setRows((list) => [...list, { min: String(Math.max(1, num(list[list.length - 1]?.min ?? "0")) * 5), price: (num(list[list.length - 1]?.price ?? "0") * 0.9).toFixed(2) }])}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-navy hover:underline"
            >
              <Icon name="plus" size={16} />
              Add tier
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">Trade columns follow each list&apos;s discount. Mixed colours count towards one tier.</span>
            {canChange && (
              <>
                {dirty && (
                  <button type="button" onClick={() => setRows(toRows(product))} className={buttonStyles.secondary}>
                    Discard
                  </button>
                )}
                <button type="submit" disabled={!dirty || act.isPending} className={buttonStyles.primary}>
                  {act.isPending ? "Saving…" : "Save tiers"}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </Card>
  );
}

// --------------------------------------------------- customer-specific prices

export function AgreedPrices({ rows, customers, products, canChange }: { rows: Agreed[]; customers: CustomerOption[]; products: Product[]; canChange: boolean }) {
  const blank = { id: "", customerId: customers[0]?.id ?? "", slug: products[0]?.slug ?? "", price: "", validUntil: "" };
  const [editing, setEditing] = useState<typeof blank | null>(null);
  const act = useAdminAction<PricingAction>("PATCH", "/api/admin/pricing");

  return (
    <Card
      title="Customer-specific prices"
      text="Agreed prices that override every price list"
      flush
      action={
        canChange ? (
          <button type="button" onClick={() => setEditing(blank)} className={buttonStyles.small}>
            <Icon name="plus" size={14} />
            Add price
          </button>
        ) : undefined
      }
    >
      {rows.length ? (
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[640px]`}>
            <thead>
              <tr>
                <th className={table.th}>Customer</th>
                <th className={table.th}>Product</th>
                <th className={`${table.th} text-right`}>Agreed price</th>
                <th className={table.th}>Valid until</th>
                {canChange && <th className={`${table.th} text-right`}><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={table.row}>
                  <td className={`${table.td} font-medium text-ink`}>{r.customer}</td>
                  <td className={`${table.td} text-body`}>{r.product}</td>
                  <td className={`${table.td} ${table.num} font-medium text-ink`}>
                    {money(r.price)} <span className="font-normal text-muted">a {r.unit}</span>
                  </td>
                  <td className={`${table.td} text-body`}>{longDate(r.validUntil)}</td>
                  {canChange && (
                    <td className={`${table.td} text-right whitespace-nowrap`}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ id: r.id, customerId: r.customerId, slug: r.slug, price: r.price.toFixed(2), validUntil: r.validUntil?.slice(0, 10) ?? "" });
                        }}
                        className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => act.run({ action: "agreed_remove", id: r.id }, { onSuccess: () => toast.success("Agreed price removed") })}
                        className="ml-4 text-xs text-muted hover:text-red-700"
                      >
                        Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-t border-[#e2e6ec] px-5 py-6 text-[13px] text-muted">No agreed prices yet.</p>
      )}

      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit agreed price" : "Add agreed price"} description="The customer pays this price for the product, whatever their price list or quantity.">
        {editing && (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              act.run(
                { action: "agreed_save", id: editing.id || undefined, customerId: editing.customerId, slug: editing.slug, price: num(editing.price), validUntil: editing.validUntil },
                {
                  onSuccess: () => {
                    toast.success("Agreed price saved. It applies in their basket now.");
                    setEditing(null);
                  },
                },
              );
            }}
          >
            <SelectInput label="Customer" value={editing.customerId} onChange={(e) => setEditing((v) => v && { ...v, customerId: e.target.value })} options={customers.map((c) => ({ value: c.id, label: c.name }))} error={act.errors.customerId?.[0]} />
            <SelectInput label="Product" value={editing.slug} onChange={(e) => setEditing((v) => v && { ...v, slug: e.target.value })} options={products.map((p) => ({ value: p.slug, label: p.name }))} error={act.errors.slug?.[0]} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Agreed price, ex VAT" prefix="£" inputMode="decimal" value={editing.price} onChange={(e) => setEditing((v) => v && { ...v, price: e.target.value })} error={act.errors.price?.[0]} required />
              <Field label="Valid until" type="date" value={editing.validUntil} onChange={(e) => setEditing((v) => v && { ...v, validUntil: e.target.value })} error={act.errors.validUntil?.[0]} hint="Leave empty for no end date" />
            </div>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setEditing(null)} className={buttonStyles.secondary}>
                Cancel
              </button>
              <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
                {act.isPending ? "Saving…" : "Save price"}
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </Card>
  );
}
