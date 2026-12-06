"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, useAdminAction } from "@/components/admin/AdminForm";
import { TermsFields } from "@/components/admin/CustomerActions";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { PriceList } from "@/lib/store/types";

type Body = { name: string; email: string; company?: string; type: "retail" | "trade"; priceList: PriceList; terms: "card" | "30-days"; creditLimit: number };

// Add a customer who ordered by phone or email. The account has no password:
// they set one with "Forgot your password?" on the login page.
export default function NewCustomerDialog({ defaultCredit }: { defaultCredit: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ name: "", email: "", company: "", type: "trade" as "retail" | "trade" });
  const [terms, setTerms] = useState({ priceList: "trade-standard" as PriceList, terms: "card" as "card" | "30-days", creditLimit: String(defaultCredit) });
  const act = useAdminAction<Body, { customer: { name: string }; redirect: string }>("POST", "/api/admin/customers", {
    success: (r) => `${r.customer.name} added. They can set a password with “Forgot your password?”`,
    refresh: false,
  });
  const trade = values.type === "trade";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonStyles.primary}>
        <Icon name="plus" size={16} />
        Add customer
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add customer" description="For someone who ordered by phone or email. They set their own password from the login page.">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              {
                name: values.name,
                email: values.email,
                company: values.company || undefined,
                type: values.type,
                priceList: trade ? terms.priceList : "retail",
                terms: trade ? terms.terms : "card",
                creditLimit: Number(terms.creditLimit) || 0,
              },
              { onSuccess: (r) => router.push(r.redirect) },
            );
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectInput
              label="Account type"
              value={values.type}
              onChange={(e) => setValues((v) => ({ ...v, type: e.target.value as "retail" | "trade" }))}
              options={[
                { value: "trade", label: "Trade account" },
                { value: "retail", label: "Retail customer" },
              ]}
              className="sm:col-span-2"
            />
            <Field label="Contact name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={act.errors.name?.[0]} autoComplete="off" required />
            <Field label="Email" type="email" value={values.email} onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))} error={act.errors.email?.[0]} autoComplete="off" required />
            <Field label={trade ? "Company" : "Company (optional)"} value={values.company} onChange={(e) => setValues((v) => ({ ...v, company: e.target.value }))} error={act.errors.company?.[0]} autoComplete="off" className="sm:col-span-2" />
          </div>
          {trade && <TermsFields values={terms} onChange={(c) => setTerms((t) => ({ ...t, ...c }))} errors={act.errors} />}
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
              {act.isPending ? "Adding…" : "Add customer"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
