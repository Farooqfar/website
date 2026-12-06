"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { Quote } from "@/lib/store/types";

type CustomerOption = { id: string; name: string; email: string; company?: string };

// Starts a quotation for a phone or email request. Staff orders go the same
// way: price the lines on the quotation, then Convert to order, so every
// manual order has a priced, sent record behind it.
export default function NewQuoteDialog({
  customers,
  intent = "quote",
  defaultOpen = false,
}: {
  customers: CustomerOption[];
  intent?: "quote" | "order";
  defaultOpen?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [customerId, setCustomerId] = useState("");
  const [values, setValues] = useState({ name: "", email: "", company: "" });
  const act = useAdminAction<{ customerId?: string; name: string; email: string; company?: string }, { quote: Quote; redirect: string }>("POST", "/api/admin/quotes", {
    success: (r) => `${r.quote.id} started. Add the lines and prices.`,
    refresh: false,
  });
  const account = customers.find((c) => c.id === customerId);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonStyles.primary}>
        <Icon name="plus" size={16} />
        {intent === "order" ? "Create order" : "New quotation"}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={intent === "order" ? "Create order" : "New quotation"}
        description={
          intent === "order"
            ? "Orders taken by phone or email start as a quotation: add the lines and prices, then convert it to an order."
            : "For a request that came in by phone or email. You add the lines and prices on the next screen."
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              account
                ? { customerId: account.id, name: account.name, email: account.email, company: account.company }
                : { name: values.name, email: values.email, company: values.company || undefined },
              { onSuccess: (r) => router.push(r.redirect) },
            );
          }}
          className="grid gap-5"
        >
          <SelectInput
            label="Customer"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={[{ value: "", label: "Someone without an account" }, ...customers.map((c) => ({ value: c.id, label: c.company ? `${c.company} (${c.name})` : c.name }))]}
            hint={intent === "order" ? "Converting needs a customer account with a delivery address" : undefined}
          />
          {!account && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Contact name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={act.errors.name?.[0]} autoComplete="off" required />
              <Field label="Email" type="email" value={values.email} onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))} error={act.errors.email?.[0]} autoComplete="off" required />
              <Field label="Company" value={values.company} onChange={(e) => setValues((v) => ({ ...v, company: e.target.value }))} error={act.errors.company?.[0]} className="sm:col-span-2" autoComplete="off" />
            </div>
          )}
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
              {act.isPending ? "Starting…" : "Start quotation"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
