"use client";

import { SelectField, TextField, firstError } from "@/components/forms/FormKit";
import type { FieldErrors } from "@/lib/api/client";
import { countries } from "@/lib/geo/countries";
import type { Address } from "@/lib/store/types";

type Section = "shipping" | "billing";

// One address, with field names like "shipping.line1" so the server's
// field errors (keyed by path) land under the right input. Country comes
// first because it decides the delivery rates and the field labels.
export default function AddressFields({
  section,
  country,
  onCountry,
  errors,
}: {
  section: Section;
  country: string;
  onCountry: (code: string) => void;
  errors: FieldErrors;
}) {
  const n = (field: string) => `${section}.${field}`;
  const err = (field: string) => firstError(errors, n(field));
  const ac = (token: string) => `${section} ${token}`;
  const postcodeLabel = country === "US" ? "ZIP code" : country === "IE" ? "Eircode" : "Postcode";
  const regionLabel = country === "GB" ? "County" : country === "US" ? "State" : "State, province or region";

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <SelectField
        label="Country"
        name={n("country")}
        value={country}
        onChange={(e) => onCountry(e.target.value)}
        autoComplete={ac("country")}
        options={countries.map((c) => ({ value: c.code, label: c.name }))}
        error={err("country")}
        className="sm:col-span-2"
      />
      <TextField label="Full name" name={n("name")} autoComplete={ac("name")} required error={err("name")} />
      <TextField label="Company" name={n("company")} autoComplete={ac("organization")} optional error={err("company")} />
      <TextField
        label="Address line 1"
        name={n("line1")}
        autoComplete={ac("address-line1")}
        required
        error={err("line1")}
        className="sm:col-span-2"
      />
      <TextField label="Address line 2" name={n("line2")} autoComplete={ac("address-line2")} optional className="sm:col-span-2" />
      <TextField label="Town or city" name={n("city")} autoComplete={ac("address-level2")} required error={err("city")} />
      <TextField label={regionLabel} name={n("region")} autoComplete={ac("address-level1")} optional error={err("region")} />
      <TextField label={postcodeLabel} name={n("postcode")} autoComplete={ac("postal-code")} required error={err("postcode")} />
      <TextField
        label="Phone"
        name={n("phone")}
        type="tel"
        autoComplete={ac("tel")}
        optional
        hint={section === "shipping" ? "For the courier, if they need to reach you" : undefined}
        error={err("phone")}
      />
    </div>
  );
}

// Reads one address back out of the form
export function readAddress(form: FormData, section: Section, country: string): Address {
  const text = (field: string) => String(form.get(`${section}.${field}`) ?? "").trim();
  const optional = (field: string) => text(field) || undefined;
  return {
    name: text("name"),
    company: optional("company"),
    line1: text("line1"),
    line2: optional("line2"),
    city: text("city"),
    region: optional("region"),
    postcode: text("postcode"),
    country,
    phone: optional("phone"),
  };
}

export function AddressLines({ address }: { address: Address }) {
  return (
    <>
      {address.company && (
        <>
          {address.company}
          <br />
        </>
      )}
      {address.line1}
      {address.line2 && `, ${address.line2}`}
      <br />
      {address.city} {address.postcode}
    </>
  );
}
