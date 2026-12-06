"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import {
  Checkbox,
  FormAlert,
  SelectField,
  TextField,
  errorMessage,
  fieldErrors,
  firstError,
} from "@/components/forms/FormKit";
import { useApiMutation, useAuth, useSessionApi } from "@/hooks/useShop";
import { countries, countryName } from "@/lib/geo/countries";
import type { SessionState } from "@/lib/session/types";
import type { Address } from "@/lib/store/types";
import { toast } from "@/lib/ui/toast";

type Details = { name: string; email: string; phone?: string; company?: string; marketing: boolean; type: "retail" | "trade" };

// Name, phone and email preferences. Trade accounts can't rename the
// company here: that changes their account with us, so it goes via the team.
export function DetailsForm({ details }: { details: Details }) {
  const router = useRouter();
  const save = useSessionApi<{ name: string; phone?: string; company?: string; marketing: boolean }, SessionState>("PATCH", "/api/account");
  const errors = fieldErrors(save.error);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (n: string) => String(form.get(n) ?? "").trim();
    save.mutate(
      {
        name: text("name"),
        phone: text("phone"),
        company: details.type === "retail" ? text("company") : undefined,
        marketing: form.get("marketing") === "on",
      },
      {
        onSuccess: () => {
          toast.success("Your details are saved");
          router.refresh();
        },
      },
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {save.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(save.error)}</FormAlert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="name" defaultValue={details.name} autoComplete="name" required error={firstError(errors, "name")} />
        <TextField label="Email" name="email" defaultValue={details.email} disabled hint="Contact us to change the email you sign in with" />
        <TextField label="Phone" name="phone" type="tel" defaultValue={details.phone} autoComplete="tel" optional error={firstError(errors, "phone")} />
        {details.type === "retail" ? (
          <TextField label="Company" name="company" defaultValue={details.company} autoComplete="organization" optional />
        ) : (
          <TextField label="Company" name="company" defaultValue={details.company} disabled hint="Contact us to change your company details" />
        )}
      </div>
      <Checkbox name="marketing" defaultChecked={details.marketing} label="Email me about new products and offers" />
      <div>
        <Button type="submit" size="md" loading={save.isPending}>
          Save details
        </Button>
      </div>
    </form>
  );
}

// Saved addresses: the first one is the default for checkout
export function AddressBook({ initial }: { initial: Address[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [adding, setAdding] = useState(initial.length === 0);
  const [country, setCountry] = useState("GB");
  const create = useApiMutation<{ address: Address; makeDefault?: boolean }, { addresses: Address[] }>("POST", "/api/account/addresses");
  const makeDefault = useApiMutation<{ index: number }, { addresses: Address[] }>("PATCH", "/api/account/addresses");
  const remove = useApiMutation<{ index: number }, { addresses: Address[] }>("DELETE", "/api/account/addresses");
  const errors = fieldErrors(create.error);
  const busy = makeDefault.isPending || remove.isPending;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (n: string) => {
      const v = String(form.get(n) ?? "").trim();
      return v || undefined;
    };
    create.mutate(
      {
        address: {
          name: text("name") ?? "",
          company: text("company"),
          line1: text("line1") ?? "",
          line2: text("line2"),
          city: text("city") ?? "",
          region: text("region"),
          postcode: text("postcode") ?? "",
          country,
          phone: text("phone"),
        },
        makeDefault: form.get("makeDefault") === "on",
      },
      {
        onSuccess: (res) => {
          setAddresses(res.addresses);
          setAdding(false);
          toast.success("Address saved");
        },
      },
    );
  }

  return (
    <div>
      {addresses.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a, i) => (
            <li key={`${a.line1}-${a.postcode}-${i}`} className={`flex flex-col border p-5 ${i === 0 ? "border-navy" : "border-[#e2e6ec]"}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-navy">{a.name}</p>
                {i === 0 && <span className="bg-navy px-2 py-0.5 text-[11px] font-semibold text-white">Default</span>}
              </div>
              <address className="mt-2 flex-1 text-[13px]/5 text-body not-italic">
                {a.company && (
                  <>
                    {a.company}
                    <br />
                  </>
                )}
                {a.line1}
                {a.line2 && `, ${a.line2}`}
                <br />
                {a.city} {a.postcode}
                <br />
                {countryName(a.country)}
              </address>
              <div className="mt-4 flex gap-4 text-[13px]">
                {i > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => makeDefault.mutate({ index: i }, { onSuccess: (res) => setAddresses(res.addresses) })}
                    className="font-semibold text-navy hover:underline disabled:opacity-50"
                  >
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove.mutate({ index: i }, { onSuccess: (res) => setAddresses(res.addresses) })}
                  className="font-medium text-muted hover:text-red-700 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <form onSubmit={onSubmit} noValidate className="mt-6 grid animate-[search-pop_0.35s_ease-out] gap-5 border border-[#e2e6ec] p-5 sm:p-6">
          <h3 className="text-base/6 font-medium text-navy">New address</h3>
          {create.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(create.error)}</FormAlert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Full name" name="name" autoComplete="name" required error={firstError(errors, "address.name")} />
            <TextField label="Company" name="company" autoComplete="organization" optional />
            <TextField label="Address line 1" name="line1" autoComplete="address-line1" required className="sm:col-span-2" error={firstError(errors, "address.line1")} />
            <TextField label="Address line 2" name="line2" autoComplete="address-line2" optional className="sm:col-span-2" />
            <TextField label="Town or city" name="city" autoComplete="address-level2" required error={firstError(errors, "address.city")} />
            <TextField label="County or region" name="region" autoComplete="address-level1" optional />
            <TextField label="Postcode" name="postcode" autoComplete="postal-code" required error={firstError(errors, "address.postcode")} />
            <SelectField
              label="Country"
              name="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              autoComplete="country"
              options={countries.map((c) => ({ value: c.code, label: c.name }))}
            />
            <TextField label="Phone" name="phone" type="tel" autoComplete="tel" optional className="sm:col-span-2" />
          </div>
          <Checkbox name="makeDefault" defaultChecked={addresses.length === 0} label="Use as my default address" />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" size="md" loading={create.isPending}>
              Save address
            </Button>
            {addresses.length > 0 && (
              <Button type="button" size="md" variant="outline" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-navy hover:underline"
        >
          <Icon name="plus" size={16} />
          Add an address
        </button>
      )}
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const logout = useAuth<Record<string, never>>("/api/auth/logout");
  return (
    <Button
      type="button"
      variant="outline"
      size="md"
      loading={logout.isPending}
      onClick={() => logout.mutate({}, { onSuccess: () => router.replace("/") })}
    >
      <Icon name="logout" size={18} />
      Sign out
    </Button>
  );
}
