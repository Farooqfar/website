"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import {
  Checkbox,
  ChoiceCard,
  FormAlert,
  PasswordField,
  SelectField,
  TextField,
  errorMessage,
  fieldErrors,
  firstError,
} from "@/components/forms/FormKit";
import { useAuth, type AuthResult } from "@/hooks/useShop";
import type { RegisterInput } from "@/lib/forms/schemas";

type AccountType = "retail" | "trade";

const sectors = [
  "Fashion & Apparel",
  "Retail & Garment Production",
  "Workwear & PPE",
  "Sports & Outdoor",
  "Bags & Luggage",
  "Footwear",
  "Furniture & Upholstery",
  "Automotive & Transport",
  "Medical & Orthopaedic",
  "Canvas, Marquees & Events",
  "Marine & Outdoor Covers",
  "Defence & Tactical",
  "Something else",
];

const safeNext = (value: string | null) =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : null;

// Customer and trade registration. A customer account can order straight
// away; a trade application is reviewed in the admin first. `lockType`
// fixes the type (the trade account page). Render inside <Suspense>.
export default function RegisterForm({ lockType }: { lockType?: AccountType }) {
  const router = useRouter();
  const params = useSearchParams();
  const initial: AccountType = lockType ?? (params.get("type") === "trade" ? "trade" : "retail");
  const [type, setType] = useState<AccountType>(initial);
  const [done, setDone] = useState<AuthResult | null>(null);
  const register = useAuth<RegisterInput>("/api/auth/register");
  const errors = fieldErrors(register.error);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const trade = type === "trade";

  useEffect(() => {
    if (!done) return;
    doneRef.current?.focus({ preventScroll: true });
    doneRef.current?.closest("[data-register-done]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [done]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => {
      const v = String(form.get(name) ?? "").trim();
      return v || undefined;
    };
    register.mutate(
      {
        accountType: type,
        name: text("name") ?? "",
        email: text("email") ?? "",
        password: String(form.get("password") ?? ""),
        company: text("company"),
        vatNumber: trade ? text("vatNumber") : undefined,
        phone: text("phone"),
        businessType: trade ? text("businessType") : undefined,
        marketing: form.get("marketing") === "on",
        terms: form.get("terms") === "on",
        website: String(form.get("website") ?? ""),
      } as RegisterInput,
      {
        onSuccess: (result) => {
          if (trade) {
            setDone(result);
            return;
          }
          // Customer accounts go straight on, unless the dev verification link should be shown
          if (result.devLink) setDone(result);
          else {
            router.replace(safeNext(params.get("next")) ?? "/account?welcome=1");
            router.refresh();
          }
        },
      },
    );
  }

  if (done) {
    return (
      <div data-register-done className="animate-[search-pop_0.4s_ease-out] border border-[#cfd9e8] bg-[#f6f8fb] p-7 sm:p-9">
        <span className="grid size-12 place-items-center rounded-full bg-navy text-white">
          <Icon name="check" size={24} />
        </span>
        <h2 ref={doneRef} tabIndex={-1} className="mt-5 text-2xl/8 font-light text-navy outline-none">
          {trade ? "Application received" : "Your account is ready"}
        </h2>
        <p className="mt-2 text-sm/6 text-body">
          {trade
            ? "We'll check your business details and email you when your trade account is approved, usually within one working day. You're signed in and can order at retail prices until then."
            : "We've sent you an email to confirm your address. You can start ordering now."}
        </p>
        {done.devLink && (
          <p className="mt-4 border-t border-[#cfd9e8] pt-4 text-xs/5 text-muted">
            Development only: email isn&apos;t connected yet.{" "}
            <a href={done.devLink} className="font-semibold text-navy underline underline-offset-2">
              Open the verification link
            </a>
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={trade ? "/products" : "/account"} size="md" arrow>
            {trade ? "Browse products" : "Go to your account"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {register.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(register.error)}</FormAlert>}

      {!lockType && (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-[13px]/5 font-medium text-navy">Account type</legend>
          <ChoiceCard
            name="accountType"
            value="retail"
            checked={!trade}
            onChange={() => setType("retail")}
            title="Customer"
            text="Order online at list prices"
          />
          <ChoiceCard
            name="accountType"
            value="trade"
            checked={trade}
            onChange={() => setType("trade")}
            title="Trade (B2B)"
            text="Trade prices and 30-day terms, after approval"
          />
        </fieldset>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="name" autoComplete="name" required error={firstError(errors, "name")} />
        <TextField
          label={trade ? "Work email" : "Email"}
          name="email"
          type="email"
          autoComplete="email"
          required
          error={firstError(errors, "email")}
        />
      </div>

      {trade && (
        <div className="grid animate-[search-pop_0.35s_ease-out] gap-5 sm:grid-cols-2">
          <TextField label="Company" name="company" autoComplete="organization" required error={firstError(errors, "company")} />
          <TextField
            label="VAT number"
            name="vatNumber"
            optional
            placeholder="For example GB123456789"
            error={firstError(errors, "vatNumber")}
          />
          <SelectField
            label="Your sector"
            name="businessType"
            optional
            className="sm:col-span-2"
            options={[{ value: "", label: "Choose…" }, ...sectors.map((s) => ({ value: s, label: s }))]}
          />
        </div>
      )}

      <TextField label="Phone" name="phone" type="tel" autoComplete="tel" optional error={firstError(errors, "phone")} />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        hint="10 characters or more, with letters and at least one number"
        error={firstError(errors, "password")}
      />

      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-3">
        <Checkbox name="marketing" label="Email me about new products and offers. Unsubscribe at any time." />
        <Checkbox
          name="terms"
          error={firstError(errors, "terms")}
          label={
            <>
              I accept the{" "}
              <Link href="/terms" className="font-medium text-navy underline underline-offset-2">
                terms of sale
              </Link>{" "}
              and the{" "}
              <Link href="/privacy" className="font-medium text-navy underline underline-offset-2">
                privacy policy
              </Link>
              .
            </>
          }
        />
      </div>

      <Button type="submit" arrow loading={register.isPending} className="w-full">
        {trade ? "Apply for a trade account" : "Create account"}
      </Button>
    </form>
  );
}
