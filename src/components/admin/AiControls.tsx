"use client";

import { useState } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, Toggle, ToggleRow, useAdminAction } from "@/components/admin/AdminForm";
import type { AiAction } from "@/lib/forms/admin-schemas";
import { toast } from "@/lib/ui/toast";

const useAi = () => useAdminAction<AiAction>("PATCH", "/api/admin/ai");

export function AssistantSwitch({ id, name, live, canChange }: { id: string; name: string; live: boolean; canChange: boolean }) {
  const act = useAi();
  return (
    <Toggle
      checked={live}
      label={`${name} on the store`}
      disabled={!canChange || act.isPending}
      onChange={(next) => act.run({ action: "assistant", id, live: next }, { onSuccess: () => toast.success(`${name} switched ${next ? "on" : "off"}`) })}
    />
  );
}

const TONES = ["Friendly and expert, British English", "Short and factual, British English", "Warm and chatty, British English"];

export function BehaviourForm({
  initial,
  canChange,
}: {
  initial: { tone: string; handoverOnRequest: boolean; handoverOnProblems: boolean; handoverWhenUnsure: boolean; showTradePrices: boolean; handoverEmail: string };
  canChange: boolean;
}) {
  const [v, setV] = useState(initial);
  const act = useAi();
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        act.run({ action: "behaviour", ...v }, { onSuccess: () => toast.success("Behaviour saved for all four assistants") });
      }}
    >
      <fieldset disabled={!canChange} className="contents">
        <SelectInput label="Tone of voice" value={v.tone} onChange={(e) => setV((x) => ({ ...x, tone: e.target.value }))} options={[...new Set([v.tone, ...TONES])].map((t) => ({ value: t, label: t }))} />
        <ToggleRow label="Hand over when asked for a person" checked={v.handoverOnRequest} onChange={(b) => setV((x) => ({ ...x, handoverOnRequest: b }))} disabled={!canChange} />
        <ToggleRow label="Hand over on order problems" note="Damaged, missing or late items" checked={v.handoverOnProblems} onChange={(b) => setV((x) => ({ ...x, handoverOnProblems: b }))} disabled={!canChange} />
        <ToggleRow label="Hand over when unsure" note="Below 70% confidence" checked={v.handoverWhenUnsure} onChange={(b) => setV((x) => ({ ...x, handoverWhenUnsure: b }))} disabled={!canChange} />
        <ToggleRow label="Show trade prices to trade accounts" checked={v.showTradePrices} onChange={(b) => setV((x) => ({ ...x, showTradePrices: b }))} disabled={!canChange} />
        <Field label="Hand-overs go to" type="email" value={v.handoverEmail} onChange={(e) => setV((x) => ({ ...x, handoverEmail: e.target.value }))} error={act.errors.handoverEmail?.[0]} />
      </fieldset>
      {canChange && (
        <div className="flex justify-end">
          <button type="submit" disabled={!dirty || act.isPending} className={buttonStyles.small}>
            {act.isPending ? "Saving…" : "Save behaviour"}
          </button>
        </div>
      )}
    </form>
  );
}

export function ReviewButton({ id }: { id: string }) {
  const act = useAi();
  return (
    <button
      type="button"
      disabled={act.isPending}
      onClick={() => act.run({ action: "review", id }, { onSuccess: () => toast.success("Marked as reviewed") })}
      className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy disabled:opacity-50"
    >
      Mark reviewed
    </button>
  );
}
