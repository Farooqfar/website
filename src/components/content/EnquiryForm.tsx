"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import {
  Checkbox,
  FormAlert,
  SelectField,
  TextArea,
  TextField,
  errorMessage,
  fieldErrors,
  firstError,
} from "@/components/forms/FormKit";
import { useApiMutation } from "@/hooks/useShop";
import type { EnquiryInput } from "@/lib/forms/schemas";
import { enquiryTopicLabels, type EnquiryTopic } from "@/lib/store/types";

export type ExtraField = {
  name: string;
  label: string;
  type?: "text" | "number" | "select";
  options?: string[];
  placeholder?: string;
  optional?: boolean;
};

type Props = {
  topic?: EnquiryTopic;
  // Show the topic menu (contact page); other pages fix the topic
  chooseTopic?: boolean;
  product?: string;
  extra?: ExtraField[];
  messageLabel?: string;
  messagePlaceholder?: string;
  submitLabel?: string;
};

// One enquiry form for the contact, logo development, made-to-order and
// trade pages. It posts to /api/enquiries; quote-type topics also open a
// quotation in the admin. On success it shows the reference to quote.
export default function EnquiryForm({
  topic: initialTopic = "general",
  chooseTopic = false,
  product,
  extra = [],
  messageLabel = "Message",
  messagePlaceholder = "What do you need, in what quantity and by when?",
  submitLabel = "Send enquiry",
}: Props) {
  const [topic, setTopic] = useState<EnquiryTopic>(initialTopic);
  const send = useApiMutation<EnquiryInput, { reference: string }>("POST", "/api/enquiries");
  const errors = fieldErrors(send.error);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // The thank-you panel is shorter than the form it replaces, so bring it
  // into view and move focus to it for keyboard and screen reader users.
  useEffect(() => {
    if (!send.isSuccess) return;
    const heading = doneRef.current;
    heading?.focus({ preventScroll: true });
    heading?.closest("[data-enquiry-done]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [send.isSuccess]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => {
      const v = String(form.get(name) ?? "").trim();
      return v || undefined;
    };
    const details: Record<string, string> = {};
    for (const f of extra) {
      const v = text(`x-${f.name}`);
      if (v) details[f.name] = v;
    }
    send.mutate({
      topic,
      name: text("name") ?? "",
      email: text("email") ?? "",
      company: text("company"),
      phone: text("phone"),
      product: text("product"),
      message: text("message") ?? "",
      details: Object.keys(details).length ? details : undefined,
      consent: form.get("consent") === "on",
      website: String(form.get("website") ?? ""),
    } as EnquiryInput);
  }

  if (send.isSuccess) {
    return (
      <div data-enquiry-done className="animate-[search-pop_0.4s_ease-out] border border-[#cfd9e8] bg-[#f6f8fb] p-8 text-center sm:p-10">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-navy text-white">
          <Icon name="check" size={26} />
        </span>
        <h3 ref={doneRef} tabIndex={-1} className="mt-5 text-2xl/8 font-light text-navy outline-none">Thank you, we&apos;ve got your enquiry</h3>
        <p className="mx-auto mt-2 max-w-md text-sm/6 text-body">
          Your reference is <strong className="font-semibold text-navy">{send.data.reference}</strong>. Our team replies within
          one working day, usually sooner.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button href="/products" size="md">
            Browse products
          </Button>
          <Button type="button" variant="secondary" size="md" onClick={() => send.reset()}>
            Send another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {send.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(send.error)}</FormAlert>}

      {chooseTopic && (
        <SelectField
          label="What can we help with?"
          name="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value as EnquiryTopic)}
          options={Object.entries(enquiryTopicLabels).map(([value, label]) => ({ value, label }))}
        />
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Your name" name="name" autoComplete="name" required error={firstError(errors, "name")} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required error={firstError(errors, "email")} />
        <TextField label="Company" name="company" autoComplete="organization" optional error={firstError(errors, "company")} />
        <TextField label="Phone" name="phone" type="tel" autoComplete="tel" optional error={firstError(errors, "phone")} />
      </div>

      {(product !== undefined || topic === "quote" || topic === "made-to-order") && (
        <TextField
          label="Product"
          name="product"
          defaultValue={product}
          placeholder="For example YKK No.5 metal zip, antique brass"
          optional
          error={firstError(errors, "product")}
        />
      )}

      {extra.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {extra.map((f) =>
            f.type === "select" ? (
              <SelectField
                key={f.name}
                label={f.label}
                name={`x-${f.name}`}
                optional={f.optional}
                options={[{ value: "", label: "Choose…" }, ...(f.options ?? []).map((o) => ({ value: o, label: o }))]}
              />
            ) : (
              <TextField
                key={f.name}
                label={f.label}
                name={`x-${f.name}`}
                type={f.type ?? "text"}
                min={f.type === "number" ? 1 : undefined}
                placeholder={f.placeholder}
                optional={f.optional}
              />
            ),
          )}
        </div>
      )}

      <TextArea
        label={messageLabel}
        name="message"
        required
        placeholder={messagePlaceholder}
        error={firstError(errors, "message")}
      />

      {/* Honeypot for bots: hidden from people and screen readers */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Checkbox
        name="consent"
        error={firstError(errors, "consent")}
        label={
          <>
            I agree to A&amp;N Trimmings contacting me about this enquiry. See our{" "}
            <Link href="/privacy" className="font-medium text-navy underline underline-offset-2">
              privacy policy
            </Link>
            .
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" arrow loading={send.isPending} className="w-full sm:w-auto">
          {submitLabel}
        </Button>
        <p className="text-xs/5 text-muted">We reply within one working day.</p>
      </div>
    </form>
  );
}
