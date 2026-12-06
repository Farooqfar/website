import type { ComponentPropsWithoutRef, ReactNode } from "react";

// Labelled form field with its error under it (forms in dialogs).
export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px]/[1.4] font-medium text-black">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-[13px]/[1.4] text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px]/[1.4] text-gray-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "block w-full border border-gray-300 bg-white px-3.5 py-3 text-sm text-black placeholder:text-gray-400 transition-colors hover:border-gray-500 aria-invalid:border-red-600";

export function Input(props: ComponentPropsWithoutRef<"input">) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function Textarea(props: ComponentPropsWithoutRef<"textarea">) {
  return <textarea {...props} className={`${inputClass} min-h-28 resize-y ${props.className ?? ""}`} />;
}
