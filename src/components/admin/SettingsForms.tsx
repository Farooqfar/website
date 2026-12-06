"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import { Card, PageHeader, StatusDot, buttonStyles, money, table } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, Toggle, ToggleRow, useAdminAction } from "@/components/admin/AdminForm";
import Icon from "@/components/ui/Icon";
import { customerEmails, staffEmails } from "@/config/admin";
import type { PaymentsInput, SettingsInput, ShippingInput } from "@/lib/forms/admin-schemas";
import type { ShippingZone, StoreSettings } from "@/lib/store/types";

// The three settings screens under Admin: Payments and VAT, Shipping zones
// and Settings. Each is one form with Discard and Save changes in the page
// header; saving writes to the store and the storefront follows at once.

const num = (s: string) => {
  const n = Number.parseFloat(s.replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const linkStyle = "inline-flex items-center gap-1.5 text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy";

function SaveBar({ dirty, pending, onDiscard }: { dirty: boolean; pending: boolean; onDiscard: () => void }) {
  return (
    <>
      {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
      <button type="button" onClick={onDiscard} disabled={!dirty || pending} className={buttonStyles.secondary}>
        Discard
      </button>
      <button type="submit" disabled={!dirty || pending} className={buttonStyles.primary}>
        {pending ? "Saving…" : "Save changes"}
      </button>
    </>
  );
}

function Figures({ rows }: { rows: { label: string; value: ReactNode; tone?: "red" }[] }) {
  return (
    <dl className="space-y-2 border-t border-[#eef1f5] pt-4 text-[13px]/5">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-3">
          <dt className="text-muted">{r.label}</dt>
          <dd className={`font-medium tabular-nums ${r.tone === "red" ? "text-red-700" : "text-ink"}`}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ------------------------------------------------------------ Payments

type PaymentsState = Omit<PaymentsInput, "vatRate" | "defaultCreditLimit"> & { vatRate: string; defaultCreditLimit: string };

const paymentsOf = (s: StoreSettings): PaymentsState => ({
  payments: { ...s.payments },
  vatRate: String(Math.round(s.vatRate * 10000) / 100),
  pricesShown: s.pricesShown,
  vatNumber: s.vatNumber,
  invoicePrefix: s.invoicePrefix,
  invoiceFooter: s.invoiceFooter,
  attachInvoice: s.attachInvoice,
  defaultCreditLimit: String(s.defaultCreditLimit),
  holdWhenOverdue: s.holdWhenOverdue,
  paymentReminders: s.paymentReminders,
});

export function PaymentsForm({
  settings,
  canChange,
  testMode,
  account,
  nextInvoice,
  previewHref,
}: {
  settings: StoreSettings;
  canChange: boolean;
  testMode: boolean;
  account: { onTerms: number; owed: number; overdue: number };
  nextInvoice: string;
  previewHref: string | null;
}) {
  const base = paymentsOf(settings);
  const [form, setForm] = useState(base);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const act = useAdminAction<PaymentsInput>("PATCH", "/api/admin/payments", { success: "Saved. Checkout uses the new settings now." });
  const set = (patch: Partial<PaymentsState>) => setForm((f) => ({ ...f, ...patch }));
  const setMethod = (key: keyof PaymentsState["payments"], on: boolean) => setForm((f) => ({ ...f, payments: { ...f.payments, [key]: on } }));
  const rate = num(form.vatRate);

  const online = testMode ? <StatusDot tone="orange">Test mode</StatusDot> : <StatusDot tone="grey">Not connected</StatusDot>;
  const methods: { key: keyof PaymentsState["payments"]; icon: "card" | "smartphone" | "wallet" | "bankTransfer" | "bill"; label: string; note: string; status: ReactNode }[] = [
    { key: "account", icon: "bill", label: "Pay on account", note: "Approved trade accounts on 30-day terms, set on the right", status: <StatusDot tone="green">Built in</StatusDot> },
    { key: "card", icon: "card", label: "Cards", note: "Visa, Mastercard and American Express", status: online },
    { key: "wallets", icon: "smartphone", label: "Apple Pay and Google Pay", note: "On phones and browsers that support them", status: online },
    { key: "paypal", icon: "wallet", label: "PayPal", note: "Paid out to the business account", status: online },
    { key: "bankTransfer", icon: "bankTransfer", label: "Bank transfer", note: "Bank details print on the invoice. Mark paid from the order", status: <StatusDot tone="green">Manual</StatusDot> },
  ];

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        act.run({
          payments: form.payments,
          vatRate: Math.min(50, Math.max(0, rate)) / 100,
          pricesShown: form.pricesShown,
          vatNumber: form.vatNumber,
          invoicePrefix: form.invoicePrefix,
          invoiceFooter: form.invoiceFooter,
          attachInvoice: form.attachInvoice,
          defaultCreditLimit: num(form.defaultCreditLimit),
          holdWhenOverdue: form.holdWhenOverdue,
          paymentReminders: form.paymentReminders,
        });
      }}
    >
      <PageHeader
        title="Payments and VAT"
        text="How customers pay, how VAT is charged and what invoices show"
        actions={canChange ? <SaveBar dirty={dirty} pending={act.isPending} onDiscard={() => setForm(base)} /> : undefined}
      />

      <fieldset disabled={!canChange} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Payment methods" text="Shown at checkout in this order. Switch one off and checkout stops offering it at once">
          <ul className="divide-y divide-[#eef1f5]">
            {methods.map((m) => (
              <li key={m.key} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                <span className="flex min-w-0 items-start gap-3">
                  <Icon name={m.icon} size={18} className="mt-0.5 text-navy" />
                  <span>
                    <span className="block text-[13px]/5 font-medium text-ink">{m.label}</span>
                    <span className="block text-xs/5 text-muted">{m.note}</span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  {form.payments[m.key] ? m.status : <StatusDot tone="grey">Off</StatusDot>}
                  <Toggle checked={form.payments[m.key]} onChange={(on) => setMethod(m.key, on)} label={m.label} disabled={!canChange} />
                </span>
              </li>
            ))}
          </ul>
          {testMode && (
            <p className="mt-4 flex items-start gap-2 border-t border-[#eef1f5] pt-4 text-xs/5 text-muted">
              <Icon name="info" size={14} className="mt-0.5 shrink-0 text-navy" />
              Cards, wallets and PayPal run in test mode until the payment provider is connected. No money moves.
            </p>
          )}
        </Card>

        <Card title="Pay on account" text="For approved trade accounts">
          <div className="grid gap-4">
            <Field label="Default payment terms" value="30 days from invoice" readOnly disabled hint="Set per account under Customers" />
            <Field label="Default credit limit" prefix="£" inputMode="decimal" value={form.defaultCreditLimit} onChange={(e) => set({ defaultCreditLimit: e.target.value })} error={act.errors.defaultCreditLimit?.[0]} hint="Offered when you approve a trade account" />
            <ToggleRow label="Hold new orders when overdue" note="Pay on account stops once an invoice is 14 days late" checked={form.holdWhenOverdue} onChange={(b) => set({ holdWhenOverdue: b })} disabled={!canChange} />
            <ToggleRow label="Send payment reminders" note="3 days before and on the due date" checked={form.paymentReminders} onChange={(b) => set({ paymentReminders: b })} disabled={!canChange} />
            <Figures
              rows={[
                { label: "Accounts on terms", value: account.onTerms.toLocaleString("en-GB") },
                { label: "Owed now", value: money(account.owed) },
                { label: "Overdue", value: money(account.overdue), tone: account.overdue > 0 ? "red" : undefined },
              ]}
            />
          </div>
        </Card>

        <Card title="VAT" text="UK VAT applies to UK deliveries. Orders sent abroad are zero-rated exports" flush>
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <Field label="VAT registration number" placeholder="GB123456789" value={form.vatNumber} onChange={(e) => set({ vatNumber: e.target.value })} error={act.errors.vatNumber?.[0]} hint="Prints on every invoice" />
            <Field label="UK VAT rate" suffix="%" inputMode="decimal" value={form.vatRate} onChange={(e) => set({ vatRate: e.target.value })} error={act.errors.vatRate?.[0]} hint="Prices are entered excluding VAT" />
          </div>
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[520px]`}>
              <thead>
                <tr>
                  <th className={table.th}>Where the order goes</th>
                  <th className={`${table.th} text-right`}>Rate</th>
                  <th className={table.th}>How it works</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={`${table.td} text-ink`}>United Kingdom</td>
                  <td className={`${table.td} ${table.num} text-ink`}>{rate}%</td>
                  <td className={`${table.td} text-body`}>Standard rate on goods and delivery</td>
                </tr>
                <tr>
                  <td className={`${table.td} text-ink`}>European Union</td>
                  <td className={`${table.td} ${table.num} text-ink`}>0%</td>
                  <td className={`${table.td} text-body`}>Zero-rated export. Import VAT and duties paid by the customer</td>
                </tr>
                <tr>
                  <td className={`${table.td} text-ink`}>Rest of the world</td>
                  <td className={`${table.td} ${table.num} text-ink`}>0%</td>
                  <td className={`${table.td} text-body`}>Zero-rated export. Duties paid by the customer</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Invoices" text="Every order has a printable invoice">
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prefix" value={form.invoicePrefix} onChange={(e) => set({ invoicePrefix: e.target.value.toUpperCase() })} error={act.errors.invoicePrefix?.[0]} />
              <Field label="Next number" value={nextInvoice} readOnly disabled />
            </div>
            <TextAreaField label="Footer note" rows={4} value={form.invoiceFooter} onChange={(e) => set({ invoiceFooter: e.target.value })} error={act.errors.invoiceFooter?.[0]} />
            <ToggleRow label="Attach the PDF to order emails" note="Once order emails are connected" checked={form.attachInvoice} onChange={(b) => set({ attachInvoice: b })} disabled={!canChange} />
            {previewHref && (
              <a href={previewHref} target="_blank" rel="noreferrer" className={linkStyle}>
                Preview the latest invoice
                <Icon name="arrowUp" size={12} className="rotate-45" />
              </a>
            )}
          </div>
        </Card>
      </fieldset>
    </form>
  );
}

// ------------------------------------------------------------ Shipping

type RateState = { id: string; label: string; eta: string; price: string };
type ZoneState = Omit<ShippingZone, "rates" | "freeOver"> & { freeOver: string; rates: RateState[] };
type ShippingState = { zones: ZoneState[]; dispatchCutOff: string };

const shippingOf = (zones: ShippingZone[], cutOff: string): ShippingState => ({
  zones: zones.map((z) => ({ ...z, freeOver: z.freeOver === null ? "" : String(z.freeOver), rates: z.rates.map((r) => ({ ...r, price: r.price.toFixed(2) })) })),
  dispatchCutOff: cutOff,
});

const CUT_OFFS = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];
const time12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export function ShippingForm({
  zones,
  dispatchCutOff,
  canChange,
  orders30,
  dispatch,
}: {
  zones: ShippingZone[];
  dispatchCutOff: string;
  canChange: boolean;
  orders30: Record<string, number>;
  dispatch: { toShip: number; shippedToday: number; shippedMonth: number };
}) {
  const base = shippingOf(zones, dispatchCutOff);
  const [form, setForm] = useState(base);
  const [selected, setSelected] = useState(zones[0]?.id ?? "uk");
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const act = useAdminAction<ShippingInput>("PATCH", "/api/admin/shipping", { success: "Saved. Checkout prices delivery from the new rates now." });
  const zoneIndex = Math.max(0, form.zones.findIndex((z) => z.id === selected));
  const zone = form.zones[zoneIndex];
  const setZone = (patch: Partial<ZoneState>) => setForm((f) => ({ ...f, zones: f.zones.map((z, i) => (i === zoneIndex ? { ...z, ...patch } : z)) }));
  const setRate = (ri: number, patch: Partial<RateState>) => setZone({ rates: zone.rates.map((r, i) => (i === ri ? { ...r, ...patch } : r)) });

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        act.run({
          dispatchCutOff: form.dispatchCutOff,
          zones: form.zones.map((z) => ({
            id: z.id,
            name: z.name,
            countries: z.countries,
            active: z.active,
            freeOver: z.freeOver.trim() === "" ? null : num(z.freeOver),
            rates: z.rates.map((r) => ({ id: r.id, label: r.label, eta: r.eta, price: num(r.price) })),
          })),
        });
      }}
    >
      <PageHeader
        title="Shipping zones"
        text="Where you deliver, what each delivery costs and how long it takes"
        actions={canChange ? <SaveBar dirty={dirty} pending={act.isPending} onDiscard={() => setForm(base)} /> : undefined}
      />

      <section aria-label="Zones" className="border border-[#e2e6ec] bg-white">
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[820px]`}>
            <thead>
              <tr>
                <th className={table.th}>Zone</th>
                <th className={table.th}>Covers</th>
                <th className={`${table.th} text-right`}>Methods</th>
                <th className={`${table.th} text-right`}>From</th>
                <th className={`${table.th} text-right`}>Free over</th>
                <th className={`${table.th} text-right`}>Orders, 30 days</th>
                <th className={table.th}>Status</th>
                <th className={`${table.th} text-right`}>
                  <span className="sr-only">Edit</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {form.zones.map((z) => {
                const from = Math.min(...z.rates.map((r) => num(r.price)));
                return (
                  <tr key={z.id} className={`${table.row} ${z.id === selected ? "bg-[#fafbfc]" : ""}`}>
                    <td className={`${table.td} font-medium whitespace-nowrap text-ink`}>{z.name}</td>
                    <td className={`${table.td} text-body`}>{z.countries}</td>
                    <td className={`${table.td} ${table.num} text-body`}>{z.rates.length}</td>
                    <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(from)}</td>
                    <td className={`${table.td} ${table.num} text-body`}>{z.freeOver.trim() ? money(num(z.freeOver)) : "–"}</td>
                    <td className={`${table.td} ${table.num} text-body`}>{(orders30[z.id] ?? 0).toLocaleString("en-GB")}</td>
                    <td className={table.td}>{z.active ? <StatusDot tone="green">Active</StatusDot> : <StatusDot tone="grey">Paused</StatusDot>}</td>
                    <td className={`${table.td} text-right`}>
                      <button type="button" onClick={() => setSelected(z.id)} aria-pressed={z.id === selected} className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy">
                        {canChange ? "Edit" : "View"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[#e2e6ec] px-5 py-3.5 text-xs text-muted">Prices exclude VAT. UK orders add VAT at checkout. Free delivery applies to the standard method and uses the basket total after discounts.</p>
      </section>

      <fieldset disabled={!canChange} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {zone && (
          <Card
            title={`${zone.name} rates`}
            text="What customers in this zone see at checkout"
            action={
              canChange && zone.rates.length < 8 ? (
                <button type="button" onClick={() => setZone({ rates: [...zone.rates, { id: "", label: "", eta: "", price: "0.00" }] })} className={buttonStyles.small}>
                  <Icon name="plus" size={14} />
                  Add rate
                </button>
              ) : undefined
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Zone name" value={zone.name} onChange={(e) => setZone({ name: e.target.value })} />
              <Field label="Covers" value={zone.countries} onChange={(e) => setZone({ countries: e.target.value })} />
              <Field label="Free standard delivery over" prefix="£" inputMode="decimal" placeholder="No free delivery" value={zone.freeOver} onChange={(e) => setZone({ freeOver: e.target.value })} hint="Leave empty for none" />
              <div className="flex items-end pb-2.5">
                <ToggleRow label="Deliver to this zone" note={zone.active ? "Shown at checkout" : "Checkout can't deliver here"} checked={zone.active} onChange={(b) => setZone({ active: b })} disabled={!canChange} />
              </div>
            </div>

            <div className="relative mt-6 overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]/5">
                <thead>
                  <tr className="border-b border-[#e2e6ec] text-left text-xs font-normal text-muted">
                    <th className="pb-2 font-normal">Method</th>
                    <th className="pb-2 pl-3 font-normal">Delivery time</th>
                    <th className="w-28 pb-2 pl-3 text-right font-normal">Price</th>
                    <th className="w-10 pb-2">
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {zone.rates.map((r, i) => {
                    const standard = r.id === "standard";
                    return (
                      <tr key={i} className="border-b border-[#eef1f5] last:border-0">
                        <td className="py-2 pr-0">
                          <input aria-label="Method name" value={r.label} onChange={(e) => setRate(i, { label: e.target.value })} className="h-9 w-full border border-[#d5dbe3] bg-white px-2.5 text-[13px] text-ink focus:border-navy focus:outline-none" />
                          {standard && <span className="mt-1 block text-[11px] text-muted">Standard method, free over the threshold</span>}
                        </td>
                        <td className="py-2 pl-3">
                          <input aria-label="Delivery time" value={r.eta} onChange={(e) => setRate(i, { eta: e.target.value })} className="h-9 w-full border border-[#d5dbe3] bg-white px-2.5 text-[13px] text-body focus:border-navy focus:outline-none" />
                        </td>
                        <td className="py-2 pl-3">
                          <span className="flex h-9 items-center border border-[#d5dbe3] bg-white px-2.5 focus-within:border-navy">
                            <span className="text-muted">£</span>
                            <input aria-label="Price" inputMode="decimal" value={r.price} onChange={(e) => setRate(i, { price: e.target.value })} className="w-full bg-transparent text-right text-[13px] text-ink tabular-nums focus:outline-none" />
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-right">
                          {!standard && canChange && (
                            <button type="button" onClick={() => setZone({ rates: zone.rates.filter((_, x) => x !== i) })} className="inline-flex size-8 items-center justify-center text-muted hover:text-red-700" aria-label={`Remove ${r.label || "this rate"}`}>
                              <Icon name="trash" size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {act.errors.zones?.[0] && <p className="mt-3 text-xs text-red-700">{act.errors.zones[0]}</p>}
          </Card>
        )}

        <div className="space-y-6">
          <Card title="Dispatch" text="Shown at checkout and on the order confirmation">
            <div className="grid gap-4">
              <SelectInput
                label="Same-day dispatch cut-off"
                value={form.dispatchCutOff}
                onChange={(e) => setForm((f) => ({ ...f, dispatchCutOff: e.target.value }))}
                options={[...new Set([...CUT_OFFS, form.dispatchCutOff])].sort().map((t) => ({ value: t, label: time12(t) }))}
                hint="Stock orders placed before this on a working day leave the same day"
                error={act.errors.dispatchCutOff?.[0]}
              />
              <Figures
                rows={[
                  { label: "Waiting to ship", value: dispatch.toShip },
                  { label: "Shipped today", value: dispatch.shippedToday },
                  { label: "Shipped this month", value: dispatch.shippedMonth },
                ]}
              />
            </div>
          </Card>
          <Card title="Carriers" text="Tracking numbers are added when you ship an order">
            <p className="text-xs/5 text-muted">Carrier accounts and label printing connect in the delivery phase. Until then, book collections with the carrier and add the tracking number on the order page. The customer sees it in their account.</p>
          </Card>
        </div>
      </fieldset>
    </form>
  );
}

// ------------------------------------------------------------ Settings

type SettingsState = Omit<SettingsInput, "keepRecordsYears" | "closeInactiveYears"> & { keepRecordsYears: string; closeInactiveYears: string };

const settingsOf = (s: StoreSettings): SettingsState => ({
  storeName: s.storeName,
  legalName: s.legalName,
  storeEmail: s.storeEmail,
  ordersEmail: s.ordersEmail,
  announcementBar: s.announcementBar,
  showStock: s.showStock,
  maintenance: s.maintenance,
  notifications: { ...s.notifications },
  cookieBanner: s.cookieBanner,
  keepRecordsYears: String(s.keepRecordsYears),
  closeInactiveYears: String(s.closeInactiveYears),
});

export function StoreSettingsForm({
  settings,
  canChange,
  announcement,
  staffTo,
}: {
  settings: StoreSettings;
  canChange: boolean;
  announcement: string | null;
  staffTo: Record<string, string>;
}) {
  const base = settingsOf(settings);
  const [form, setForm] = useState(base);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const act = useAdminAction<SettingsInput>("PATCH", "/api/admin/settings", {
    success: () => (form.maintenance !== settings.maintenance ? (form.maintenance ? "Maintenance mode is on. Customers see the holding page." : "Maintenance mode is off. The store is open.") : "Saved. The store shows the changes now."),
  });
  const set = (patch: Partial<SettingsState>) => setForm((f) => ({ ...f, ...patch }));
  const setEmail = (key: string, on: boolean) => setForm((f) => ({ ...f, notifications: { ...f.notifications, [key]: on } }));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        act.run({ ...form, keepRecordsYears: Number(form.keepRecordsYears), closeInactiveYears: Number(form.closeInactiveYears) });
      }}
    >
      <PageHeader
        title="Settings"
        text="Store details, emails, the website and customer data"
        actions={canChange ? <SaveBar dirty={dirty} pending={act.isPending} onDiscard={() => setForm(base)} /> : undefined}
      />

      <fieldset disabled={!canChange} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Store details" text="Used on invoices, quotations and emails">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-ink">Logo</p>
              <div className="flex items-center gap-4">
                <span className="relative block h-[88px] w-28 overflow-hidden border border-[#e2e6ec] bg-white">
                  <Image src="/images/brand/an-logo.png" alt="A&N Trimmings logo" width={105} height={132} className="absolute top-[-22px] left-[3px] h-[132px] w-[105px] max-w-none object-cover" />
                </span>
                <p className="text-xs/5 text-muted">The logo is part of the website build. Send a new file to your developer to change it.</p>
              </div>
            </div>
            <Field label="Store name" value={form.storeName} onChange={(e) => set({ storeName: e.target.value })} error={act.errors.storeName?.[0]} />
            <Field label="Legal name" value={form.legalName} onChange={(e) => set({ legalName: e.target.value })} error={act.errors.legalName?.[0]} hint="Prints on invoices and quotations" />
            <Field label="Contact email" type="email" value={form.storeEmail} onChange={(e) => set({ storeEmail: e.target.value })} error={act.errors.storeEmail?.[0]} />
            <Field label="Orders email" type="email" value={form.ordersEmail} onChange={(e) => set({ ordersEmail: e.target.value })} error={act.errors.ordersEmail?.[0]} hint="Gets new orders and quote requests" />
            <Field label="Currency" value="GBP, pound sterling" readOnly disabled />
            <Field label="Time zone" value="London (GMT/BST)" readOnly disabled />
            <Field label="Units" value="Metres and centimetres" readOnly disabled />
            <Field label="Order number prefix" value="AN-" readOnly disabled />
          </div>
        </Card>

        <Card title="Website" text="Changes show on the live store at once">
          <div className="grid gap-4">
            <ToggleRow label="Announcement bar" note="Above the header on every page" checked={form.announcementBar} onChange={(b) => set({ announcementBar: b })} disabled={!canChange} />
            <div>
              <p className="text-xs text-muted">{announcement ? `First message: “${announcement}”` : "No live messages yet"}</p>
              <a href="/admin/content?tab=pages" className={`${linkStyle} mt-1`}>
                Edit messages
              </a>
            </div>
            <ToggleRow label="Show stock on product pages" note="As In stock or Low stock" checked={form.showStock} onChange={(b) => set({ showStock: b })} disabled={!canChange} />
            <ToggleRow label="Maintenance mode" note="Customers see a holding page. Staff can still sign in" checked={form.maintenance} onChange={(b) => set({ maintenance: b })} disabled={!canChange} />
            <a href="/" target="_blank" rel="noreferrer" className={linkStyle}>
              View store
              <Icon name="arrowUp" size={12} className="rotate-45" />
            </a>
          </div>
        </Card>

        <Card title="Email notifications" text="Who gets an email, and when. Sending starts once email is connected">
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <div>
              <p className="border-b border-[#e2e6ec] pb-2 text-xs text-muted">To staff</p>
              <ul className="mt-3 grid gap-3.5">
                {staffEmails.map((e) => (
                  <li key={e.key}>
                    <ToggleRow label={e.label} note={staffTo[e.key] ?? e.to} checked={!!form.notifications[e.key]} onChange={(b) => setEmail(e.key, b)} disabled={!canChange} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="border-b border-[#e2e6ec] pb-2 text-xs text-muted">To customers</p>
              <ul className="mt-3 grid gap-3.5">
                {customerEmails.map((e) => (
                  <li key={e.key}>
                    <ToggleRow label={e.label} note={e.note} checked={!!form.notifications[e.key]} onChange={(b) => setEmail(e.key, b)} disabled={!canChange} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        <Card title="Privacy and UK GDPR" text="Cookies, and how long customer data is kept">
          <div className="grid gap-4">
            <ToggleRow label="Cookie banner" note="The store sets essential cookies only today. Analytics will wait for consent" checked={form.cookieBanner} onChange={(b) => set({ cookieBanner: b })} disabled={!canChange} />
            <SelectInput
              label="Keep orders and invoices for"
              value={form.keepRecordsYears}
              onChange={(e) => set({ keepRecordsYears: e.target.value })}
              options={[6, 7, 8, 10, 12].map((y) => ({ value: String(y), label: `${y} years` }))}
              hint="HMRC needs 6 years of records"
              error={act.errors.keepRecordsYears?.[0]}
            />
            <SelectInput
              label="Close inactive accounts after"
              value={form.closeInactiveYears}
              onChange={(e) => set({ closeInactiveYears: e.target.value })}
              options={[1, 2, 3, 5, 7, 10].map((y) => ({ value: String(y), label: `${y} year${y === 1 ? "" : "s"}` }))}
              hint="Accounts with no order or sign-in for this long"
              error={act.errors.closeInactiveYears?.[0]}
            />
          </div>
        </Card>
      </fieldset>
    </form>
  );
}
