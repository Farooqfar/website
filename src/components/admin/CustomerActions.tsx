"use client";

import { useState } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import type { CustomerAction } from "@/lib/forms/admin-schemas";
import type { PriceList } from "@/lib/store/types";

const listOptions = [
  { value: "trade-standard", label: "Trade standard" },
  { value: "trade-gold", label: "Trade gold" },
];
const termOptions = [
  { value: "card", label: "Card at checkout" },
  { value: "30-days", label: "30 days on account" },
];

// Price list, payment terms and credit limit: approving a trade application
// and changing an account later use the same fields
export function TermsFields({
  values,
  onChange,
  errors,
  retail,
}: {
  values: { priceList: PriceList; terms: "card" | "30-days"; creditLimit: string };
  onChange: (next: Partial<{ priceList: PriceList; terms: "card" | "30-days"; creditLimit: string }>) => void;
  errors: Record<string, string[] | undefined>;
  retail?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectInput
        label="Price list"
        value={values.priceList}
        onChange={(e) => onChange({ priceList: e.target.value as PriceList })}
        options={retail ? [{ value: "retail", label: "Retail" }] : listOptions}
        disabled={retail}
        error={errors.priceList?.[0]}
      />
      <SelectInput
        label="Payment terms"
        value={values.terms}
        onChange={(e) => onChange({ terms: e.target.value as "card" | "30-days" })}
        options={retail ? [termOptions[0]] : termOptions}
        disabled={retail}
        error={errors.terms?.[0]}
      />
      {values.terms === "30-days" && (
        <Field
          label="Credit limit"
          prefix="£"
          inputMode="decimal"
          value={values.creditLimit}
          onChange={(e) => onChange({ creditLimit: e.target.value })}
          error={errors.creditLimit?.[0]}
          hint="Orders on account can't go over this"
          className="sm:col-span-2"
        />
      )}
    </div>
  );
}

// Approve (with a price list and terms) or reject a trade application
export function ApplicationActions({ id, name, defaultCredit, compact }: { id: string; name: string; defaultCredit: number; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [values, setValues] = useState({ priceList: "trade-standard" as PriceList, terms: "card" as "card" | "30-days", creditLimit: String(defaultCredit) });
  const act = useAdminAction<CustomerAction>("PATCH", `/api/admin/customers/${id}`, {
    success: () => (open ? `${name} approved. They see trade prices from their next page.` : `Application from ${name} rejected`),
  });

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {confirmReject ? (
        <>
          <button type="button" onClick={() => setConfirmReject(false)} className="px-2 text-xs text-muted hover:text-navy">
            Keep
          </button>
          <button type="button" disabled={act.isPending} onClick={() => act.run({ action: "reject" })} className={`${buttonStyles.small} border-red-300 text-red-700 hover:border-red-600`}>
            Confirm reject
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setConfirmReject(true)} className={compact ? "px-2 text-xs text-muted transition-colors hover:text-red-700" : buttonStyles.small}>
            Reject
          </button>
          <button type="button" onClick={() => setOpen(true)} className={`${buttonStyles.small} border-navy`}>
            Approve
          </button>
        </>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={`Approve ${name}`} description="Choose the price list and how they pay. You can change both later on their customer page.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "approve", priceList: values.priceList, terms: values.terms, creditLimit: Number(values.creditLimit) || 0 },
              { onSuccess: () => setOpen(false) },
            );
          }}
          className="grid gap-6"
        >
          <TermsFields values={values} onChange={(c) => setValues((v) => ({ ...v, ...c }))} errors={act.errors} />
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
              {act.isPending ? "Approving…" : "Approve trade account"}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

// Price list, terms and credit limit on a customer's page
export function AccountTerms({
  id,
  retail,
  initial,
  canChange,
}: {
  id: string;
  retail: boolean;
  initial: { priceList: PriceList; terms: "card" | "30-days"; creditLimit: number };
  canChange: boolean;
}) {
  const start = { priceList: initial.priceList, terms: initial.terms, creditLimit: String(initial.creditLimit) };
  const [values, setValues] = useState(start);
  const act = useAdminAction<CustomerAction>("PATCH", `/api/admin/customers/${id}`, { success: "Account terms saved. Prices change on their next page." });
  const dirty = JSON.stringify(values) !== JSON.stringify(start);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act.run({ action: "update", priceList: values.priceList, terms: values.terms, creditLimit: Number(values.creditLimit) || 0 });
      }}
    >
      <fieldset disabled={!canChange} className="contents">
        <TermsFields values={values} onChange={(c) => setValues((v) => ({ ...v, ...c }))} errors={act.errors} retail={retail} />
      </fieldset>
      {canChange && !retail && (
        <div className="mt-5 flex justify-end gap-2.5">
          {dirty && (
            <button type="button" onClick={() => setValues(start)} className={buttonStyles.secondary}>
              Discard
            </button>
          )}
          <button type="submit" disabled={!dirty || act.isPending} className={buttonStyles.primary}>
            {act.isPending ? "Saving…" : "Save terms"}
          </button>
        </div>
      )}
    </form>
  );
}

// Suspend an open account, or reopen a suspended or rejected one
export function AccountStatus({ id, name, status }: { id: string; name: string; status: "active" | "suspended" | "rejected" }) {
  const [confirm, setConfirm] = useState(false);
  const act = useAdminAction<CustomerAction>("PATCH", `/api/admin/customers/${id}`, {
    success: status === "active" ? `${name} suspended. They are signed out and can't order.` : `${name} reopened`,
  });
  if (status !== "active") {
    return (
      <button type="button" disabled={act.isPending} onClick={() => act.run({ action: "reactivate" })} className={buttonStyles.primary}>
        Reopen account
      </button>
    );
  }
  return confirm ? (
    <>
      <button type="button" onClick={() => setConfirm(false)} className={buttonStyles.secondary}>
        Keep open
      </button>
      <button type="button" disabled={act.isPending} onClick={() => act.run({ action: "suspend" }, { onSuccess: () => setConfirm(false) })} className={buttonStyles.danger}>
        Confirm suspend
      </button>
    </>
  ) : (
    <button type="button" onClick={() => setConfirm(true)} className={buttonStyles.secondary}>
      Suspend account
    </button>
  );
}
