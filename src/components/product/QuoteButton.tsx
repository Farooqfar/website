"use client";

import { useState, type FormEvent } from "react";
import Button, { type ButtonProps } from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { useRequestQuote } from "@/hooks/useShop";
import { ApiRequestError } from "@/lib/api/client";
import type { PriceUnit } from "@/lib/catalog/types";
import { quantityWithUnit } from "@/lib/format";
import type { Selection } from "@/lib/session/types";

type QuoteButtonProps = {
  product: { slug: string; name: string; unit: PriceUnit; minOrder: number };
  quantity?: number;
  selection?: Selection;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
};

// "Request a quote" button and its form. Sends POST /api/quotes with the
// session's CSRF token; the server checks the product, quantity and options.
export default function QuoteButton({
  product,
  quantity,
  selection = {},
  label = "Request a quote",
  variant = "outline",
  size = "sm",
  className,
}: QuoteButtonProps) {
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const quote = useRequestQuote();
  const startQuantity = Math.max(quantity ?? product.minOrder, product.minOrder);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const next: Record<string, string | undefined> = {};
    if (text("name").length < 2) next.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text("email"))) next.email = "Enter a valid email address";
    const qty = Number.parseInt(text("quantity"), 10);
    if (!Number.isFinite(qty) || qty < product.minOrder) {
      next.quantity = `Minimum ${quantityWithUnit(product.minOrder, product.unit)}`;
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    quote.mutate(
      {
        slug: product.slug,
        quantity: qty,
        selection,
        name: text("name"),
        email: text("email"),
        company: text("company") || undefined,
        message: text("message") || undefined,
        website: text("website") || undefined,
      },
      {
        onSuccess: (res) => setReference(res.reference),
        onError: (error) => {
          if (error instanceof ApiRequestError && error.fields) {
            setErrors(Object.fromEntries(Object.entries(error.fields).map(([k, v]) => [k, v?.[0]])));
          }
        },
      },
    );
  };

  const close = () => {
    setOpen(false);
    setReference(null);
    setErrors({});
    quote.reset();
  };

  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={reference ? "Quote request sent" : "Request a quote"}
        description={reference ? undefined : `${product.name}. We reply within one working day.`}
      >
        {reference ? (
          <div>
            <p className="text-sm/6 text-gray-700">
              Thanks. Your reference is <strong className="font-semibold text-black">{reference}</strong>. Our sales
              team will email your quote, usually within one working day.
            </p>
            <Button className="mt-6" size="md" onClick={close}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="quote-name" error={errors.name}>
              <Input id="quote-name" name="name" autoComplete="name" required aria-invalid={!!errors.name || undefined} aria-describedby={errors.name ? "quote-name-error" : undefined} />
            </Field>
            <Field label="Email" htmlFor="quote-email" error={errors.email}>
              <Input id="quote-email" name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email || undefined} aria-describedby={errors.email ? "quote-email-error" : undefined} />
            </Field>
            <Field label="Company (optional)" htmlFor="quote-company">
              <Input id="quote-company" name="company" autoComplete="organization" />
            </Field>
            <Field
              label={`Quantity (${product.unit === "metre" ? "metres" : product.unit === "each" ? "items" : `${product.unit}s`})`}
              htmlFor="quote-quantity"
              error={errors.quantity}
            >
              <Input
                id="quote-quantity"
                name="quantity"
                type="number"
                inputMode="numeric"
                min={product.minOrder}
                defaultValue={startQuantity}
                aria-invalid={!!errors.quantity || undefined}
                aria-describedby={errors.quantity ? "quote-quantity-error" : undefined}
              />
            </Field>
            <Field label="Message (optional)" htmlFor="quote-message" hint="Delivery date, colours, anything we should know" className="sm:col-span-2">
              <Textarea id="quote-message" name="message" maxLength={1000} />
            </Field>
            {/* Honeypot: hidden from people, bots fill it in */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="quote-website">Website</label>
              <input id="quote-website" name="website" tabIndex={-1} autoComplete="off" />
            </div>
            {quote.error && !(quote.error instanceof ApiRequestError && quote.error.fields) && (
              <p role="alert" className="text-sm text-red-700 sm:col-span-2">
                {quote.error.message}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <Button type="submit" size="md" loading={quote.isPending}>
                Send quote request
              </Button>
              <p className="text-xs/5 text-gray-500">We only use your details to reply to this request.</p>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
