"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AdminLinkButton, Card, PageHeader, StatusDot, Thumb, buttonStyles, money, quoteTone, table } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, inputClass, useAdminAction } from "@/components/admin/AdminForm";
import Icon from "@/components/ui/Icon";
import { toast } from "@/lib/ui/toast";
import type { PriceTier, PriceUnit } from "@/lib/catalog/types";
import type { QuoteAction } from "@/lib/forms/admin-schemas";
import { quoteStatusLabels, type Quote, type QuoteLine } from "@/lib/store/types";

export type QuoteProduct = { slug: string; name: string; sku: string; image: string; unit: PriceUnit; tiers: PriceTier[] };

type EditLine = Omit<QuoteLine, "quantity" | "unitPrice"> & { quantity: string; unitPrice: string };

const DISPATCH = ["Within 2 working days", "Within 5 working days", "Within 10 working days", "Made to order, 3 to 4 weeks"];
const TERMS = ["Card before dispatch", "Bank transfer before dispatch", "30 days on account"];
const STEPS = ["Received", "In review", "Sent to customer", "Accepted", "Converted to order"];

const priceAt = (tiers: PriceTier[], qty: number) => (tiers.find((t) => qty >= t.min && (t.max === null || qty <= t.max)) ?? tiers[0]).price;
const round = (n: number) => Math.round(n * 100) / 100;
const num = (s: string) => {
  const n = Number(s.replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const shortDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" }) : "Not yet");
// The editable copy of a quotation: numbers as typed text
const formOf = (quote: Quote, trade: boolean) => ({
  lines: (quote.lines ?? []).map((l) => ({ ...l, quantity: String(l.quantity), unitPrice: l.unitPrice.toFixed(2) })) as EditLine[],
  delivery: (quote.delivery ?? 0).toFixed(2),
  validUntil: quote.validUntil ?? "",
  dispatch: quote.dispatch ?? DISPATCH[1],
  paymentTerms: quote.paymentTerms ?? (trade ? TERMS[2] : TERMS[0]),
  reply: quote.reply ?? "",
  owner: quote.owner ?? "",
});
const options = (list: string[], current: string) => [...(current && !list.includes(current) ? [current] : []), ...list].map((v) => ({ value: v, label: v }));

// The quotation page from the admin design: price each line against the
// list, set the terms, send it, record the customer's answer and turn it
// into an order. Totals and the price guide update as staff type.
export default function QuoteEditor({
  quote,
  products,
  staff,
  priceList,
  vatRate,
  chargeVat,
  canChange,
  request,
  customerCard,
  activity,
}: {
  quote: Quote;
  products: QuoteProduct[];
  staff: { id: string; name: string }[];
  priceList: { name: string; discount: number } | null;
  vatRate: number;
  chargeVat: boolean;
  canChange: boolean;
  request: ReactNode;
  customerCard: ReactNode;
  activity: ReactNode;
}) {
  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const initial = useMemo(() => formOf(quote, !!priceList), [quote, priceList]);
  const [form, setForm] = useState(initial);
  const [focus, setFocus] = useState(0);
  const [adding, setAdding] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const act = useAdminAction<QuoteAction, { quote: Quote }>("PATCH", `/api/admin/quotes/${quote.id}`);
  const messages: Record<QuoteAction["action"], string> = {
    save: "Draft saved",
    send: `Quotation sent to ${quote.customer.name}`,
    accept: "Recorded as accepted. You can convert it to an order now.",
    decline: "Recorded as declined",
    reopen: "Quotation reopened for changes",
    convert: "Order created from this quotation",
  };
  const run = (action: QuoteAction["action"]) => {
    const body: QuoteAction =
      action === "save" || action === "send"
        ? {
            action,
            lines: form.lines.map((l) => ({ ...l, quantity: Math.max(1, Math.round(num(l.quantity))), unitPrice: round(num(l.unitPrice)) })),
            delivery: round(num(form.delivery)),
            validUntil: form.validUntil,
            dispatch: form.dispatch,
            paymentTerms: form.paymentTerms,
            reply: form.reply,
            owner: form.owner,
          }
        : ({ action } as QuoteAction);
    act.run(body, {
      onSuccess: (r) => {
        toast.success(messages[action]);
        setForm(formOf(r.quote, !!priceList));
      },
    });
  };

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const setLine = (i: number, patch: Partial<EditLine>) =>
    setForm((f) => ({
      ...f,
      lines: f.lines.map((l, j) => {
        if (j !== i) return l;
        const next = { ...l, ...patch };
        const p = next.slug ? bySlug.get(next.slug) : undefined;
        if (p && patch.quantity !== undefined) next.listPrice = priceAt(p.tiers, Math.max(1, num(patch.quantity)));
        return next;
      }),
    }));
  const addLine = (slug: string) => {
    const p = bySlug.get(slug);
    if (!p) return;
    const qty = p.tiers[0].min || 1;
    const list = priceAt(p.tiers, qty);
    setForm((f) => ({
      ...f,
      lines: [
        ...f.lines,
        {
          id: `l-${Date.now().toString(36)}`,
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          unit: p.unit,
          detail: "",
          quantity: String(qty),
          listPrice: list,
          unitPrice: (list * (1 - (priceList?.discount ?? 0))).toFixed(2),
        },
      ],
    }));
    setFocus(form.lines.length);
    setAdding(false);
  };

  const subtotal = round(form.lines.reduce((s, l) => s + num(l.unitPrice) * num(l.quantity), 0));
  const delivery = round(num(form.delivery));
  const vat = chargeVat ? round((subtotal + delivery) * vatRate) : 0;
  const listTotal = form.lines.reduce((s, l) => s + l.listPrice * num(l.quantity), 0);
  const avgOff = listTotal ? Math.round(((listTotal - subtotal) / listTotal) * 100) : 0;

  const editable = canChange && (quote.status === "new" || quote.status === "in_review" || quote.status === "sent") && !quote.orderId;
  const step = quote.orderId ? 4 : quote.status === "accepted" ? 3 : quote.status === "sent" ? 2 : quote.status === "in_review" ? 1 : quote.status === "declined" ? 2 : 0;
  const stepNotes = [shortDate(quote.createdAt), quote.status === "new" ? "Not yet" : step >= 1 ? "Done" : "Not yet", shortDate(quote.sentAt), quote.status === "accepted" || quote.orderId ? "Done" : quote.status === "declined" ? "Declined" : "Not yet", quote.orderId ?? "Not yet"];

  const guideLine = form.lines[focus] ?? form.lines[0];
  const guide = guideLine?.slug ? bySlug.get(guideLine.slug) : undefined;
  const guideQty = guideLine ? Math.max(1, num(guideLine.quantity)) : 1;
  const floor = guide && priceList ? round(priceAt(guide.tiers, guideQty) * (1 - priceList.discount)) : null;
  const quoted = guideLine ? round(num(guideLine.unitPrice)) : 0;
  const placed = new Date(quote.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={{ label: "Quotations", href: "/admin/quotations" }}
        title={quote.id}
        badge={
          <span className="inline-flex h-7 items-center border border-[#d5dbe3] px-2.5">
            <StatusDot tone={quoteTone[quote.status]}>{quote.orderId ? "Ordered" : quoteStatusLabels[quote.status]}</StatusDot>
          </span>
        }
        text={`Requested by ${quote.customer.name}${quote.customer.company ? `, ${quote.customer.company}` : ""}, on ${placed}`}
        actions={
          <>
            {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
            {editable && (
              <button type="button" disabled={act.isPending || !dirty} onClick={() => run("save")} className={buttonStyles.secondary}>
                Save draft
              </button>
            )}
            <AdminLinkButton href={`/admin/quote-pdf/${quote.id}`} icon="eye" external>
              Preview PDF
            </AdminLinkButton>
            {editable && (
              <button type="button" disabled={act.isPending} onClick={() => run("send")} className={buttonStyles.primary}>
                <Icon name="send" size={16} />
                {quote.status === "sent" ? "Send again" : "Send quotation"}
              </button>
            )}
          </>
        }
      />

      <ol className="grid grid-cols-5 gap-2" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <span className={`block h-0.5 ${i <= step ? (quote.status === "declined" && i === 3 ? "bg-[#9aa6b6]" : "bg-navy") : "bg-[#e2e6ec]"}`} />
            <span className={`mt-2 block text-xs/4 ${i <= step ? "font-medium text-navy" : "text-muted"}`}>{label}</span>
            <span className="block text-[11px]/4 text-muted">{stepNotes[i]}</span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          {request}

          <Card title="Quote lines" text={editable ? "Edit quantities and unit prices, totals update as you type" : "Prices as sent to the customer"}>
            <div className="relative -mx-5 overflow-x-auto">
              <table className={`${table.table} min-w-[680px]`}>
                <thead>
                  <tr>
                    <th className={table.th}>Product</th>
                    <th className={`${table.th} text-right`}>Quantity</th>
                    <th className={`${table.th} text-right`}>List price</th>
                    <th className={`${table.th} text-right`}>Unit price</th>
                    <th className={`${table.th} text-right`}>Discount</th>
                    <th className={`${table.th} text-right`}>Total</th>
                    {editable && <th className={`${table.th} w-10`}><span className="sr-only">Remove</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {form.lines.map((l, i) => {
                    const p = l.slug ? bySlug.get(l.slug) : undefined;
                    const unit = num(l.unitPrice);
                    const off = l.listPrice ? Math.round(((l.listPrice - unit) / l.listPrice) * 100) : 0;
                    return (
                      <tr key={l.id} onFocusCapture={() => setFocus(i)} className={focus === i && form.lines.length > 1 ? "bg-[#fafbfc]" : ""}>
                        <td className={table.td}>
                          <span className="flex items-center gap-3">
                            {p ? <Thumb src={p.image} /> : <span className="grid size-9 shrink-0 place-items-center bg-[#f5f5f7] text-muted"><Icon name="box" size={16} /></span>}
                            <span className="min-w-0">
                              <span className="block font-medium text-ink">{l.name}</span>
                              {editable ? (
                                <input
                                  value={l.detail ?? ""}
                                  onChange={(e) => setLine(i, { detail: e.target.value })}
                                  placeholder="Colour, size or finish"
                                  aria-label={`Details for ${l.name}`}
                                  maxLength={160}
                                  className="mt-0.5 block w-full min-w-48 border-b border-transparent bg-transparent text-xs text-muted placeholder:text-muted/60 hover:border-[#d5dbe3] focus:border-navy focus:text-ink focus:outline-none"
                                />
                              ) : (
                                l.detail && <span className="block text-xs text-muted">{l.detail}</span>
                              )}
                            </span>
                          </span>
                        </td>
                        <td className={`${table.td} text-right`}>
                          {editable ? (
                            <input value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} inputMode="numeric" aria-label={`Quantity of ${l.name}`} className={`${inputClass} ml-auto h-9 w-24 text-right tabular-nums`} />
                          ) : (
                            <span className="tabular-nums">{num(l.quantity).toLocaleString("en-GB")}</span>
                          )}
                        </td>
                        <td className={`${table.td} ${table.num} text-muted`}>{money(l.listPrice)}</td>
                        <td className={`${table.td} text-right`}>
                          {editable ? (
                            <input value={l.unitPrice} onChange={(e) => setLine(i, { unitPrice: e.target.value })} inputMode="decimal" aria-label={`Unit price of ${l.name}`} className={`${inputClass} ml-auto h-9 w-24 text-right tabular-nums`} />
                          ) : (
                            <span className="tabular-nums">{money(unit)}</span>
                          )}
                        </td>
                        <td className={`${table.td} ${table.num} ${off > 0 ? "text-[#1f7a4d]" : off < 0 ? "text-[#b54708]" : "text-muted"}`}>{unit === 0 ? "Free" : off ? `${off}%` : "None"}</td>
                        <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(round(unit * num(l.quantity)))}</td>
                        {editable && (
                          <td className={`${table.td} text-right`}>
                            <button type="button" onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, j) => j !== i) }))} aria-label={`Remove ${l.name}`} className="grid size-8 place-items-center text-muted transition-colors hover:text-red-700">
                              <Icon name="trash" size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {form.lines.length === 0 && <p className="py-6 text-center text-[13px] text-muted">No lines yet. Add the products the customer asked for.</p>}
            {editable &&
              (adding ? (
                <div className="mt-4 flex flex-wrap items-end gap-2.5">
                  <SelectInput
                    label="Product"
                    className="min-w-64 flex-1"
                    defaultValue=""
                    onChange={(e) => e.target.value && addLine(e.target.value)}
                    options={[{ value: "", label: "Choose a product" }, ...products.map((p) => ({ value: p.slug, label: `${p.name} (${p.sku})` }))]}
                    autoFocus
                  />
                  <button type="button" onClick={() => setAdding(false)} className={buttonStyles.secondary}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setAdding(true)} className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-navy hover:underline">
                  <Icon name="plus" size={16} />
                  Add product
                </button>
              ))}

            <div className="mt-5 flex flex-wrap items-end justify-between gap-6 border-t border-[#e2e6ec] pt-5">
              <p className="flex items-center gap-2 text-xs text-muted">
                <span aria-hidden="true" className={`size-1.5 ${avgOff > 25 ? "bg-[#c2410c]" : "bg-[#1f7a4d]"}`} />
                {listTotal ? `${avgOff}% under list price on average${avgOff > 25 ? ", check with a manager" : ""}` : "Lines show their list price as you add them"}
              </p>
              <dl className="w-full max-w-72 space-y-2 text-[13px]/5">
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">Subtotal</dt>
                  <dd className="text-ink tabular-nums">{money(subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <dt className="text-muted">Delivery</dt>
                  <dd>
                    {editable ? (
                      <span className="relative block">
                        <span className="pointer-events-none absolute inset-y-0 left-2.5 grid place-items-center text-xs text-muted">£</span>
                        <input value={form.delivery} onChange={(e) => set({ delivery: e.target.value })} inputMode="decimal" aria-label="Delivery charge" className={`${inputClass} h-8 w-24 pl-6 text-right tabular-nums`} />
                      </span>
                    ) : (
                      <span className="text-ink tabular-nums">{delivery ? money(delivery) : "Free"}</span>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">{chargeVat ? `VAT at ${Math.round(vatRate * 100)}%` : "VAT, zero rated export"}</dt>
                  <dd className="text-ink tabular-nums">{money(vat)}</dd>
                </div>
                <div className="flex justify-between gap-6 border-t border-[#e2e6ec] pt-3 text-sm">
                  <dt className="font-medium text-navy">Quote total</dt>
                  <dd className="font-semibold text-navy tabular-nums">{money(round(subtotal + delivery + vat))}</dd>
                </div>
              </dl>
            </div>
            {act.errors.lines && <p className="mt-3 text-xs text-red-700">{act.errors.lines[0]}</p>}
          </Card>

          <Card title="Terms and message" text="Shown on the PDF quotation sent to the customer">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Valid until" type="date" value={form.validUntil} onChange={(e) => set({ validUntil: e.target.value })} disabled={!editable} error={act.errors.validUntil?.[0]} />
              <SelectInput label="Dispatch" value={form.dispatch} onChange={(e) => set({ dispatch: e.target.value })} options={options(DISPATCH, form.dispatch)} disabled={!editable} />
              <SelectInput label="Payment terms" value={form.paymentTerms} onChange={(e) => set({ paymentTerms: e.target.value })} options={options(TERMS, form.paymentTerms)} disabled={!editable} />
            </div>
            <TextAreaField label="Message to customer" className="mt-4" rows={3} value={form.reply} onChange={(e) => set({ reply: e.target.value })} disabled={!editable} placeholder={`Thanks ${quote.customer.name.split(" ")[0]}, here is our price…`} error={act.errors.reply?.[0]} />
            <SelectInput
              label="Owner"
              className="mt-4 sm:max-w-64"
              value={form.owner}
              onChange={(e) => set({ owner: e.target.value })}
              options={[{ value: "", label: "Unassigned" }, ...staff.map((s) => ({ value: s.id, label: s.name }))]}
              disabled={!editable}
              error={act.errors.owner?.[0]}
            />
          </Card>
        </div>

        <div className="space-y-6">
          {customerCard}

          <Card title="Price guide" text={guide ? `${guide.name}, per ${guide.unit}` : "Add a catalogue product to see its prices"}>
            {guide && (
              <>
                <dl className="divide-y divide-[#eef1f5] text-[13px]/5">
                  {guide.tiers.map((t) => {
                    const here = guideQty >= t.min && (t.max === null || guideQty <= t.max);
                    return (
                      <div key={t.min} className={`flex justify-between gap-4 py-2 ${here ? "font-medium text-navy" : "text-body"}`}>
                        <dt>{t.max === null ? `${t.min.toLocaleString("en-GB")} and over` : `${t.min.toLocaleString("en-GB")} to ${t.max.toLocaleString("en-GB")}`}</dt>
                        <dd className="tabular-nums">{money(t.price)}</dd>
                      </div>
                    );
                  })}
                  {priceList && floor !== null && (
                    <div className="flex justify-between gap-4 py-2 font-medium text-ink">
                      <dt>{priceList.name}, at {guideQty.toLocaleString("en-GB")}</dt>
                      <dd className="tabular-nums">{money(floor)}</dd>
                    </div>
                  )}
                </dl>
                {floor !== null && quoted > 0 && (
                  <p className={`mt-3 flex items-start gap-2 text-xs/5 ${quoted < floor ? "text-[#b54708]" : "text-[#1f7a4d]"}`}>
                    <span aria-hidden="true" className={`mt-1.5 size-1.5 shrink-0 ${quoted < floor ? "bg-[#c2410c]" : "bg-[#1f7a4d]"}`} />
                    {quoted < floor
                      ? `Quoted at ${money(quoted)}, ${Math.round((floor - quoted) * 100)}p under ${priceList?.name}`
                      : `Quoted at ${money(quoted)}, at or above ${priceList?.name}`}
                  </p>
                )}
              </>
            )}
          </Card>

          {activity}

          <Card title="Convert to order" text={quote.orderId ? `This quotation became order ${quote.orderId}.` : "Available once the customer accepts. The order keeps these prices and terms."}>
            {quote.orderId ? (
              <AdminLinkButton href={`/admin/orders/${quote.orderId}`} icon="cart">
                Open {quote.orderId}
              </AdminLinkButton>
            ) : canChange && quote.status === "sent" ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={act.isPending} onClick={() => run("accept")} className={buttonStyles.small}>
                  Customer accepted
                </button>
                <button type="button" disabled={act.isPending} onClick={() => run("decline")} className={`${buttonStyles.small} hover:border-red-600 hover:text-red-700`}>
                  Customer declined
                </button>
              </div>
            ) : canChange && quote.status === "declined" ? (
              <button type="button" disabled={act.isPending} onClick={() => run("reopen")} className={buttonStyles.secondary}>
                <Icon name="refresh" size={16} />
                Reopen
              </button>
            ) : (
              <button type="button" disabled={!canChange || quote.status !== "accepted" || act.isPending} onClick={() => run("convert")} className={quote.status === "accepted" ? buttonStyles.primary : buttonStyles.secondary}>
                <Icon name="cart" size={16} />
                Convert to order
              </button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
