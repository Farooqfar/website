"use client";

import { useRouter } from "next/navigation";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { useApiMutation } from "@/hooks/useShop";
import { ApiRequestError, type FieldErrors } from "@/lib/api/client";
import { toast } from "@/lib/ui/toast";

// Form parts and the write hook for the admin. Inputs are 40px tall with a
// hairline border, as in the admin design; the field error sits under the
// field and is linked with aria-describedby.

export const inputClass =
  "block h-10 w-full min-w-0 border border-[#d5dbe3] bg-white px-3 text-[13px] text-ink placeholder:text-muted/80 transition-[border-color,box-shadow] duration-200 hover:border-[#9aa6b6] focus:border-navy focus:shadow-[0_0_0_3px_rgb(11_42_91/0.1)] focus:outline-none aria-invalid:border-red-600 disabled:bg-[#f6f7f9] disabled:text-muted";

type FieldBase = { label: string; error?: string; hint?: ReactNode; className?: string; prefix?: string; suffix?: string };

function FieldShell({ id, label, error, hint, className = "", children }: FieldBase & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs/4 font-medium text-navy">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-xs/4 text-red-700">
          <Icon name="danger" size={14} className="mt-px" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[11px]/4 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const described = (id: string, error?: string, hint?: ReactNode) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Field({ label, error, hint, className, prefix, suffix, ...props }: FieldBase & ComponentPropsWithoutRef<"input">) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-[13px] text-muted">{prefix}</span>}
        <input
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={described(id, error, hint)}
          className={`${inputClass} ${prefix ? "pl-7" : ""} ${suffix ? "pr-14" : ""}`}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-xs text-muted">{suffix}</span>}
      </div>
    </FieldShell>
  );
}

export function TextAreaField({ label, error, hint, className, ...props }: FieldBase & ComponentPropsWithoutRef<"textarea">) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <textarea
        rows={4}
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={described(id, error, hint)}
        className={`${inputClass} h-auto py-2.5 text-[13px]/5`}
      />
    </FieldShell>
  );
}

export function SelectInput({
  label,
  error,
  hint,
  className,
  options,
  ...props
}: FieldBase & { options: { value: string; label: string }[] } & ComponentPropsWithoutRef<"select">) {
  const auto = useId();
  const id = props.id ?? auto;
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        <select
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={described(id, error, hint)}
          className={`${inputClass} cursor-pointer appearance-none pr-9`}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
      </div>
    </FieldShell>
  );
}

// The rectangular switch from the admin design
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[18px] w-8 shrink-0 items-center border p-[2px] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "border-navy bg-navy" : "border-[#cfd6df] bg-[#e7ebf0]"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`block h-3 w-3.5 bg-white transition-transform duration-200 ease-out ${checked ? "translate-x-3.5" : "translate-x-0"}`}
      />
    </button>
  );
}

// A row with a label, a note and a switch (Status and visibility, Website)
export function ToggleRow({
  label,
  note,
  checked,
  onChange,
  disabled,
  status,
}: {
  label: string;
  note?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  status?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[13px]/5 font-medium text-ink">{label}</p>
        {note && <p className="text-[11px]/4 text-muted">{note}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {status}
        <Toggle checked={checked} onChange={onChange} label={label} disabled={disabled} />
      </div>
    </div>
  );
}

export function fieldErrorsOf(error: unknown): FieldErrors {
  return error instanceof ApiRequestError ? (error.fields ?? {}) : {};
}

// A write to an admin API route. Shows a toast, refreshes the server-rendered
// page so lists and figures update, and leaves field errors to the form.
export function useAdminAction<V, R = unknown>(
  method: "POST" | "PATCH" | "DELETE",
  path: string,
  { success, refresh = true }: { success?: string | ((result: R) => string); refresh?: boolean } = {},
) {
  const router = useRouter();
  const mutation = useApiMutation<V, R>(method, path);
  return {
    ...mutation,
    errors: fieldErrorsOf(mutation.error),
    run: (vars: V, options?: { onSuccess?: (result: R) => void; onError?: (error: Error) => void }) =>
      mutation.mutate(vars, {
        onSuccess: (result) => {
          const message = typeof success === "function" ? success(result) : success;
          if (message) toast.success(message);
          if (refresh) router.refresh();
          options?.onSuccess?.(result);
        },
        onError: (error) => {
          const fields = fieldErrorsOf(error);
          if (!Object.keys(fields).length) toast.error(error.message);
          options?.onError?.(error);
        },
      }),
  };
}

// The save bar of long settings forms
export function SaveActions({
  dirty,
  pending,
  onDiscard,
  label = "Save changes",
  form,
}: {
  dirty: boolean;
  pending: boolean;
  onDiscard: () => void;
  label?: string;
  form?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      {dirty && <span className="mr-1 text-xs text-muted">Unsaved changes</span>}
      <button
        type="button"
        onClick={onDiscard}
        disabled={!dirty || pending}
        className="inline-flex h-10 items-center border border-[#d5dbe3] bg-white px-4 text-[13px] font-medium text-navy transition-colors hover:border-navy disabled:opacity-50"
      >
        Discard
      </button>
      <button
        type="submit"
        form={form}
        disabled={pending}
        className="inline-flex h-10 items-center gap-2 bg-navy px-4 text-[13px] font-medium text-white transition-colors hover:bg-navy-hover disabled:opacity-60"
      >
        {pending && <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
        {label}
      </button>
    </div>
  );
}
