"use client";

import { useState } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { OrderAction } from "@/lib/forms/admin-schemas";
import type { OrderStatus } from "@/lib/store/types";

const CARRIERS = ["DPD", "Royal Mail", "DHL", "UPS", "Parcelforce", "Own van"];

type Props = {
  id: string;
  status: OrderStatus;
  paymentStatus: "pending" | "paid" | "refunded" | "on_account";
  refundable: number;
  canChange: boolean;
};

// The buttons at the top of an order: the next step for its status, refunds
// and cancelling. Each opens a short dialog when it needs details.
export function OrderActions({ id, status, paymentStatus, refundable, canChange }: Props) {
  const [dialog, setDialog] = useState<"ship" | "refund" | "cancel" | null>(null);
  const [ship, setShip] = useState({ carrier: "DPD", number: "" });
  const [refund, setRefund] = useState({ amount: refundable.toFixed(2), reason: "" });
  const [cancel, setCancel] = useState({ reason: "", restock: true });
  const close = () => setDialog(null);
  const act = useAdminAction<OrderAction>("PATCH", `/api/admin/orders/${id}`, {
    success: () =>
      ({ ship: "Marked as shipped. The customer can track it now.", refund: "Refund recorded", cancel: "Order cancelled" } as Record<string, string>)[dialog ?? ""] ??
      "Order updated",
  });
  const closed = status === "cancelled" || status === "refunded";
  const shipped = status === "shipped" || status === "delivered";

  if (!canChange) return null;

  const next = (() => {
    if (closed) return null;
    if (status === "awaiting_payment") return { label: "Mark as paid", icon: "banknote" as const, run: () => act.run({ action: "mark_paid" }) };
    if (status === "paid") return { label: "Start picking", icon: "box" as const, run: () => act.run({ action: "status", status: "processing" }) };
    if (status === "processing" || status === "on_account") return { label: "Mark as shipped", icon: "delivery" as const, run: () => setDialog("ship") };
    if (status === "shipped") return { label: "Mark as delivered", icon: "checkCircle" as const, run: () => act.run({ action: "status", status: "delivered" }) };
    return null;
  })();

  return (
    <>
      {!closed && !shipped && (
        <button type="button" onClick={() => setDialog("cancel")} className={`${buttonStyles.secondary} hover:border-red-600 hover:text-red-700`}>
          Cancel order
        </button>
      )}
      {paymentStatus === "on_account" && (
        <button type="button" disabled={act.isPending} onClick={() => act.run({ action: "mark_paid" })} className={buttonStyles.secondary}>
          <Icon name="wallet" size={16} />
          Record payment
        </button>
      )}
      {refundable > 0 && paymentStatus === "paid" && (
        <button type="button" onClick={() => setDialog("refund")} className={buttonStyles.secondary}>
          <Icon name="undo" size={16} />
          Refund
        </button>
      )}
      {next && (
        <button type="button" disabled={act.isPending} onClick={next.run} className={buttonStyles.primary}>
          <Icon name={next.icon} size={16} />
          {next.label}
        </button>
      )}

      <Dialog open={dialog === "ship"} onClose={close} title="Mark as shipped" description="The customer sees the carrier and tracking number in their account and on Track order.">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            act.run({ action: "ship", ...ship }, { onSuccess: close });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectInput label="Carrier" value={ship.carrier} onChange={(e) => setShip((s) => ({ ...s, carrier: e.target.value }))} options={CARRIERS.map((c) => ({ value: c, label: c }))} error={act.errors.carrier?.[0]} />
            <Field label="Tracking number" value={ship.number} onChange={(e) => setShip((s) => ({ ...s, number: e.target.value }))} error={act.errors.number?.[0]} autoComplete="off" required />
          </div>
          <DialogButtons onCancel={close} pending={act.isPending} label="Mark as shipped" />
        </form>
      </Dialog>

      <Dialog open={dialog === "refund"} onClose={close} title="Refund" description={`Up to £${refundable.toFixed(2)} can go back to the customer. A refund of the full amount closes the order.`}>
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            act.run({ action: "refund", amount: Number(refund.amount) || 0, reason: refund.reason }, { onSuccess: close });
          }}
        >
          <Field label="Amount, including VAT" prefix="£" inputMode="decimal" value={refund.amount} onChange={(e) => setRefund((r) => ({ ...r, amount: e.target.value }))} error={act.errors.amount?.[0]} />
          <TextAreaField label="Reason" rows={3} value={refund.reason} onChange={(e) => setRefund((r) => ({ ...r, reason: e.target.value }))} error={act.errors.reason?.[0]} hint="Kept on the order history. The customer doesn't see it." />
          <DialogButtons onCancel={close} pending={act.isPending} label="Record refund" />
        </form>
      </Dialog>

      <Dialog open={dialog === "cancel"} onClose={close} title="Cancel order" description="The customer's account shows the order as cancelled. Anything they paid needs a refund through the payment provider.">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            act.run({ action: "cancel", ...cancel }, { onSuccess: close });
          }}
        >
          <TextAreaField label="Reason" rows={3} value={cancel.reason} onChange={(e) => setCancel((c) => ({ ...c, reason: e.target.value }))} error={act.errors.reason?.[0]} />
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
            <input type="checkbox" className="admin-check" checked={cancel.restock} onChange={(e) => setCancel((c) => ({ ...c, restock: e.target.checked }))} />
            Put the items back in stock
          </label>
          <DialogButtons onCancel={close} pending={act.isPending} label="Cancel order" danger />
        </form>
      </Dialog>
    </>
  );
}

function DialogButtons({ onCancel, pending, label, danger }: { onCancel: () => void; pending: boolean; label: string; danger?: boolean }) {
  return (
    <div className="flex justify-end gap-2.5">
      <button type="button" onClick={onCancel} className={buttonStyles.secondary}>
        Back
      </button>
      <button type="submit" disabled={pending} className={danger ? `${buttonStyles.primary} bg-red-700 hover:bg-red-800` : buttonStyles.primary}>
        {pending ? "Saving…" : label}
      </button>
    </div>
  );
}

// Notes for the team on an order. Customers never see them.
export function OrderNote({ id }: { id: string }) {
  const [text, setText] = useState("");
  const act = useAdminAction<OrderAction>("PATCH", `/api/admin/orders/${id}`, { success: "Note added" });
  return (
    <form
      className="mt-6"
      onSubmit={(e) => {
        e.preventDefault();
        act.run({ action: "note", text }, { onSuccess: () => setText("") });
      }}
    >
      <TextAreaField
        label="Internal note"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a note for the team, the customer will not see it"
        error={act.errors.text?.[0]}
      />
      <button type="submit" disabled={act.isPending || !text.trim()} className={`${buttonStyles.small} mt-3`}>
        {act.isPending ? "Adding…" : "Add note"}
      </button>
    </form>
  );
}
