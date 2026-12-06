"use client";

import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { ApiRequestError, type FieldErrors } from "@/lib/api/client";

// Form controls in the storefront style: square fields with a navy focus
// border, the label above, the error under the field (linked with
// aria-describedby). Used by contact, account, trade and checkout forms.

export const fieldClass =
  "block w-full border border-line-strong bg-white px-4 text-sm text-ink placeholder:text-muted/80 transition-[border-color,box-shadow] duration-200 hover:border-[#9aa6b6] focus:border-navy focus:shadow-[0_0_0_3px_rgb(11_42_91/0.12)] focus:outline-none aria-invalid:border-red-600 aria-invalid:focus:shadow-[0_0_0_3px_rgb(220_38_38/0.15)] disabled:bg-surface";

type Base = { label: string; error?: string; hint?: string; optional?: boolean; className?: string };

function Wrapper({ id, label, error, hint, optional, className = "", children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-[13px]/5 font-medium text-navy">
        {label}
        {optional && <span className="text-xs font-normal text-muted">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px]/5 text-red-700">
          <Icon name="danger" size={16} className="mt-0.5" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs/5 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({ label, error, hint, optional, className, ...props }: Base & ComponentPropsWithoutRef<"input">) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${fieldClass} h-12`}
      />
    </Wrapper>
  );
}

export function PasswordField({ label, error, hint, className, ...props }: Base & ComponentPropsWithoutRef<"input">) {
  const auto = useId();
  const id = props.id ?? auto;
  const [shown, setShown] = useState(false);
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={shown ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`${fieldClass} h-12 pr-12`}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center text-muted transition-colors hover:text-navy"
        >
          <Icon name={shown ? "eyeClosed" : "eye"} size={18} />
        </button>
      </div>
    </Wrapper>
  );
}

export function TextArea({ label, error, hint, optional, className, ...props }: Base & ComponentPropsWithoutRef<"textarea">) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <textarea
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${fieldClass} min-h-32 resize-y py-3`}
      />
    </Wrapper>
  );
}

export function SelectField({
  label,
  error,
  hint,
  optional,
  className,
  options,
  ...props
}: Base & ComponentPropsWithoutRef<"select"> & { options: { value: string; label: string }[] }) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <div className="relative">
        <select
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`${fieldClass} h-12 appearance-none pr-10`}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted" />
      </div>
    </Wrapper>
  );
}

export function Checkbox({ label, error, className = "", ...props }: { label: ReactNode; error?: string; className?: string } & ComponentPropsWithoutRef<"input">) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={id} className="relative flex cursor-pointer items-start gap-3 text-[13px]/5 text-body">
        <input
          {...props}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="peer mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none border border-line-strong bg-white transition-colors checked:border-navy checked:bg-navy aria-invalid:border-red-600"
        />
        <Icon
          name="check"
          size={14}
          className="pointer-events-none absolute mt-[3px] ml-[2px] text-white opacity-0 peer-checked:opacity-100"
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 pl-[30px] text-[13px]/5 text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

// Choice cards (account type, delivery speed, payment method)
export function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  title,
  text,
  aside,
  icon,
  disabled,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  title: string;
  text?: ReactNode;
  aside?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label
      className={`relative flex cursor-pointer items-start gap-3.5 border p-4 transition-[border-color,background-color,box-shadow] duration-200 ${
        checked ? "border-navy bg-[#f6f8fb] shadow-[inset_0_0_0_1px_var(--color-navy)]" : "border-line-strong bg-white hover:border-[#9aa6b6]"
      } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className="peer mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none rounded-full border border-line-strong bg-white transition-[border-width,border-color] checked:border-[5px] checked:border-navy"
      />
      {icon && <span className="mt-px text-navy">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-sm/5 font-semibold text-navy">{title}</span>
        {text && <span className="mt-0.5 block text-[13px]/5 text-muted">{text}</span>}
      </span>
      {aside && <span className="text-sm/5 font-semibold text-navy tabular-nums">{aside}</span>}
    </label>
  );
}

// The banner above a form when the request failed as a whole
export function FormAlert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-[#cfd9e8] bg-[#f4f7fb] text-navy",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 border px-4 py-3 text-[13px]/5 ${styles}`}>
      <Icon name={tone === "success" ? "checkCircle" : tone === "info" ? "info" : "danger"} size={18} className="mt-px" />
      <div>{children}</div>
    </div>
  );
}

// Field errors from a failed request, by field name
export function fieldErrors(error: unknown): FieldErrors {
  return error instanceof ApiRequestError ? (error.fields ?? {}) : {};
}
export const firstError = (errors: FieldErrors, name: string) => errors[name]?.[0];
export function errorMessage(error: unknown) {
  if (!error) return null;
  if (error instanceof ApiRequestError) return error.message;
  return "Something went wrong. Try again.";
}
