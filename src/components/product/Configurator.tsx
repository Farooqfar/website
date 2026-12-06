"use client";

import { useRef, type KeyboardEvent } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import Select from "@/components/ui/Select";
import type { ProductOptions, SelectOption } from "@/lib/catalog/types";
import type { Selection } from "@/lib/session/types";

export type ConfiguratorErrors = Partial<Record<keyof Selection, string | undefined>>;

type Props = {
  options: ProductOptions;
  selection: Selection;
  errors: ConfiguratorErrors;
  onChange: (key: keyof Selection, value: string) => void;
};

export function OptionSelect({
  id,
  label,
  placeholder,
  choices,
  value,
  error,
  onChange,
  extraLabel,
}: {
  id: keyof Selection;
  label: string;
  placeholder: string;
  choices: (SelectOption & { extra?: number })[];
  value?: string;
  error?: string;
  onChange: (value: string) => void;
  // Shows what a choice adds to the unit price, e.g. "(+£0.12)"
  extraLabel?: (extra: number) => string;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={`option-${id}`} className="mb-2 block text-[13px] font-medium text-black">
        {label}
      </label>
      <Select
        id={`option-${id}`}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `option-${id}-error` : undefined}
        wrapperClassName="w-full"
        className={`h-11.5 text-sm ${value ? "" : "text-gray-500"} ${error ? "border-red-600" : ""}`}
      >
        <option value="">{placeholder}</option>
        {choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
            {c.extra && extraLabel ? ` (${extraLabel(c.extra)})` : ""}
          </option>
        ))}
      </Select>
      {error && (
        <p id={`option-${id}-error`} className="mt-1.5 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

// Arrow keys move the choice inside a radio group (swatches, slider cards)
export function useRovingRadio(count: number, onSelect: (index: number) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + count) % count;
    refs.current[next]?.focus();
    onSelect(next);
  };
  return { refs, onKeyDown };
}

// "Step 1 – Zip" and "Step 2 – Sliders & stoppers" from the product page
// design.
export default function Configurator({ options, selection, errors, onChange }: Props) {
  const colour = options.colours.find((c) => c.code === selection.colour);
  const swatches = useRovingRadio(options.colours.length, (i) => onChange("colour", options.colours[i].code));
  const sliders = useRovingRadio(options.sliders.length, (i) => onChange("slider", options.sliders[i].value));

  return (
    <div className="mt-6 space-y-4">
      <fieldset aria-labelledby="step-1-title" className="border border-gray-200 px-5 pt-5 pb-5">
        <p id="step-1-title" className="text-[15px] font-semibold text-black">
          Step 1 – Zip
        </p>
        <div className="mt-4 flex items-center justify-between gap-3 text-[13px]">
          <p id="colour-label">
            <span className="font-medium text-black">Tape colour:</span>{" "}
            <span className="text-gray-600">{colour ? `${colour.code} ${colour.name}` : "Choose a colour"}</span>
          </p>
          <Link href="/collections/master-colour-cards" className="text-navy underline underline-offset-2 hover:text-black">
            View all colours
          </Link>
        </div>
        <div role="radiogroup" aria-labelledby="colour-label" className="mt-3 flex flex-wrap gap-2.5">
          {options.colours.map((c, i) => {
            const on = c.code === selection.colour;
            return (
              <button
                key={c.code}
                id={i === 0 ? "option-colour" : undefined}
                ref={(el) => {
                  swatches.refs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${c.code} ${c.name}`}
                tabIndex={on || (!selection.colour && i === 0) ? 0 : -1}
                onClick={() => onChange("colour", c.code)}
                onKeyDown={(e) => swatches.onKeyDown(e, i)}
                className={`size-9 border transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 ${
                  on ? "border-white shadow-[0_0_0_2px_var(--color-navy)]" : "border-black/10"
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>
        {errors.colour && <p className="mt-1.5 text-xs text-red-700">{errors.colour}</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <OptionSelect
            id="rollWidth"
            label="Roll width of teeth"
            placeholder="Choose width"
            choices={options.rollWidths}
            value={selection.rollWidth}
            error={errors.rollWidth}
            onChange={(v) => onChange("rollWidth", v)}
          />
          <OptionSelect
            id="rollQuantity"
            label="Roll quantity"
            placeholder="Choose roll"
            choices={options.rollQuantities}
            value={selection.rollQuantity}
            error={errors.rollQuantity}
            onChange={(v) => onChange("rollQuantity", v)}
          />
        </div>
      </fieldset>

      <fieldset aria-labelledby="step-2-title" className="border border-gray-200 px-5 pt-5 pb-5">
        <p className="flex items-center gap-2 text-[15px] font-semibold text-black">
          <span id="step-2-title">Step 2 – Sliders &amp; stoppers</span>
          <span className="group relative inline-flex">
            <button type="button" aria-describedby="sliders-tip" aria-label="About sliders and stoppers" className="text-gray-500 hover:text-black" data-press="off">
              <Icon name="info" size={16} />
            </button>
            <span
              id="sliders-tip"
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-60 -translate-x-1/2 bg-navy px-3 py-2 text-xs/5 font-normal text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
            >
              We fit the sliders and stoppers to your zip before it ships.
            </span>
          </span>
        </p>
        <p id="slider-label" className="mt-4 text-[13px] font-medium text-black">
          Roll sliders
        </p>
        <div role="radiogroup" aria-labelledby="slider-label" className="mt-2 grid gap-3 sm:grid-cols-2">
          {options.sliders.map((s, i) => {
            const on = s.value === selection.slider;
            return (
              <button
                key={s.value}
                id={i === 0 ? "option-slider" : undefined}
                ref={(el) => {
                  sliders.refs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on || (!selection.slider && i === 0) ? 0 : -1}
                onClick={() => onChange("slider", s.value)}
                onKeyDown={(e) => sliders.onKeyDown(e, i)}
                className={`border px-3.5 py-3 text-left transition-colors ${
                  on
                    ? "border-navy bg-navy/[0.03] shadow-[inset_0_0_0_1px_var(--color-navy)]"
                    : errors.slider
                      ? "border-red-600"
                      : "border-gray-200 hover:border-gray-400"
                }`}
              >
                <span className="block text-[13px] font-semibold text-black">{s.label}</span>
                <span className="mt-0.5 block text-[13px] text-gray-600">{s.use}</span>
              </button>
            );
          })}
        </div>
        {errors.slider && <p className="mt-1.5 text-xs text-red-700">{errors.slider}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <OptionSelect
            id="sliderQuantity"
            label="Slider qty"
            placeholder="Select"
            choices={options.sliderQuantities}
            value={selection.sliderQuantity}
            onChange={(v) => onChange("sliderQuantity", v)}
          />
          <OptionSelect
            id="topStopper"
            label="Top stoppers"
            placeholder="Select"
            choices={options.topStoppers}
            value={selection.topStopper}
            onChange={(v) => onChange("topStopper", v)}
          />
          <OptionSelect
            id="bottomStopper"
            label="Bottom stoppers"
            placeholder="Select"
            choices={options.bottomStoppers}
            value={selection.bottomStopper}
            onChange={(v) => onChange("bottomStopper", v)}
          />
        </div>
      </fieldset>
    </div>
  );
}
