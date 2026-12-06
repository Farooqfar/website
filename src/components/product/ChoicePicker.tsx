"use client";

import Link from "next/link";
import { OptionSelect, useRovingRadio, type ConfiguratorErrors } from "@/components/product/Configurator";
import type { ChoiceGroup, ProductChoices } from "@/lib/catalog/types";
import type { Selection } from "@/lib/session/types";

type Props = {
  choices: ProductChoices;
  selection: Selection;
  errors: ConfiguratorErrors;
  onChange: (key: keyof Selection, value: string) => void;
  // What a choice adds to the unit price, in the buy box's VAT mode
  extraLabel: (extra: number) => string;
};

// Colour swatches, as on the zip configurator's "Tape colour" row
function Swatches({ group, value, error, onChange }: { group: ChoiceGroup; value?: string; error?: string; onChange: (v: string) => void }) {
  const radios = useRovingRadio(group.choices.length, (i) => onChange(group.choices[i].value));
  const picked = group.choices.find((c) => c.value === value);
  const labelId = `${group.key}-label`;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <p id={labelId}>
          <span className="font-medium text-black">{group.label}:</span>{" "}
          <span className="text-gray-600">{picked ? `${picked.value} ${picked.label}` : "Choose a colour"}</span>
        </p>
        <Link href="/collections/master-colour-cards" className="shrink-0 text-navy underline underline-offset-2 hover:text-black">
          View all colours
        </Link>
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="mt-3 flex flex-wrap gap-2.5">
        {group.choices.map((c, i) => {
          const on = c.value === value;
          return (
            <button
              key={c.value}
              id={i === 0 ? `option-${group.key}` : undefined}
              ref={(el) => {
                radios.refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${c.value} ${c.label}`}
              title={c.label}
              tabIndex={on || (!value && i === 0) ? 0 : -1}
              onClick={() => onChange(c.value)}
              onKeyDown={(e) => radios.onKeyDown(e, i)}
              className={`size-9 border transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 ${
                on ? "border-white shadow-[0_0_0_2px_var(--color-navy)]" : "border-black/10"
              }`}
              style={{ backgroundColor: c.hex ?? "#d9dde3" }}
            />
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-700">{error}</p>}
    </div>
  );
}

// Choice cards, as on the zip configurator's "Roll sliders" row
function Cards({ group, value, error, onChange, extraLabel }: { group: ChoiceGroup; value?: string; error?: string; onChange: (v: string) => void; extraLabel: (n: number) => string }) {
  const radios = useRovingRadio(group.choices.length, (i) => onChange(group.choices[i].value));
  const labelId = `${group.key}-label`;
  return (
    <div>
      <p id={labelId} className="text-[13px] font-medium text-black">
        {group.label}
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className={`mt-2 grid gap-3 ${group.choices.length > 2 ? "@md:grid-cols-3" : "@xs:grid-cols-2"}`}>
        {group.choices.map((c, i) => {
          const on = c.value === value;
          return (
            <button
              key={c.value}
              id={i === 0 ? `option-${group.key}` : undefined}
              ref={(el) => {
                radios.refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (!value && i === 0) ? 0 : -1}
              onClick={() => onChange(c.value)}
              onKeyDown={(e) => radios.onKeyDown(e, i)}
              className={`border px-3.5 py-3 text-left transition-colors ${
                on ? "border-navy bg-navy/[0.03] shadow-[inset_0_0_0_1px_var(--color-navy)]" : error ? "border-red-600" : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <span className="block text-[13px] font-semibold text-black">{c.label}</span>
              {(c.note || c.extra) && (
                <span className="mt-0.5 block text-[13px] text-gray-600">
                  {c.note}
                  {c.note && c.extra ? " · " : ""}
                  {c.extra ? extraLabel(c.extra) : ""}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-700">{error}</p>}
    </div>
  );
}

// "Step 1 – Thread", "Step 1 – Hook and loop", "Step 1 – Ribbon": the
// choices a range needs, in the zip configurator's style. Selects sit two
// to a row; swatches and cards take the full width.
export default function ChoicePicker({ choices, selection, errors, onChange, extraLabel }: Props) {
  const rows: (ChoiceGroup | ChoiceGroup[])[] = [];
  for (const group of choices.groups) {
    const last = rows[rows.length - 1];
    if (group.display === "select" && Array.isArray(last) && last.length < 2) last.push(group);
    else rows.push(group.display === "select" ? [group] : group);
  }

  return (
    <fieldset aria-labelledby="choices-title" className="@container mt-6 space-y-5 border border-gray-200 px-5 pt-5 pb-5">
      <p id="choices-title" className="text-[15px] font-semibold text-black">
        {choices.title}
      </p>
      {rows.map((row) =>
        Array.isArray(row) ? (
          <div key={row.map((g) => g.key).join("-")} className={`grid gap-3 ${row.length > 1 ? "@xs:grid-cols-2" : ""}`}>
            {row.map((g) => (
              <OptionSelect
                key={g.key}
                id={g.key}
                label={g.label}
                placeholder={`Choose ${g.label.toLowerCase()}`}
                choices={g.choices}
                value={selection[g.key]}
                error={errors[g.key]}
                onChange={(v) => onChange(g.key, v)}
                extraLabel={extraLabel}
              />
            ))}
          </div>
        ) : row.display === "swatches" ? (
          <Swatches key={row.key} group={row} value={selection[row.key]} error={errors[row.key]} onChange={(v) => onChange(row.key, v)} />
        ) : (
          <Cards key={row.key} group={row} value={selection[row.key]} error={errors[row.key]} onChange={(v) => onChange(row.key, v)} extraLabel={extraLabel} />
        ),
      )}
    </fieldset>
  );
}

// The first choice of each group, so the price shown is a real one
export function defaultChoices(choices: ProductChoices | null): Selection {
  const out: Selection = {};
  for (const g of choices?.groups ?? []) {
    if (g.display !== "select" && g.choices[0]) out[g.key] = g.choices[0].value;
  }
  return out;
}
