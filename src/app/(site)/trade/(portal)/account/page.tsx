import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressBook, DetailsForm, SignOutButton } from "@/components/portal/AccountSettings";
import { Panel, PortalHeader, PortalSkeleton } from "@/components/portal/PortalUI";
import { siteConfig } from "@/config/site";
import { requireTradePage } from "@/lib/server/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { priceListLabels } from "@/lib/store/types";

export const metadata: Metadata = { title: "Account" };

async function Account() {
  const c = await requireTradePage("/trade/account");
  const terms = [
    { label: "Company", value: c.company ?? "—" },
    { label: "VAT number", value: c.vatNumber ?? "—" },
    { label: "Price list", value: priceListLabels[c.priceList] },
    { label: "Payment terms", value: c.terms === "30-days" ? "30 days on account" : "Card at checkout" },
    { label: "Credit limit", value: c.creditLimit ? formatPrice(c.creditLimit) : "—" },
    { label: "Customer since", value: formatDate(c.createdAt) },
  ];
  return (
    <>
      <PortalHeader title="Account" text="Your details, delivery addresses and the terms of your trade account." actions={<SignOutButton />} />
      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-8">
          <Panel title="Your details">
            <div className="p-5 sm:p-6">
              <DetailsForm
                details={{ name: c.name, email: c.email, phone: c.phone, company: c.company, marketing: c.marketing, type: c.type }}
              />
            </div>
          </Panel>
          <Panel title="Delivery addresses">
            <div className="p-5 sm:p-6">
              <AddressBook initial={c.addresses} />
            </div>
          </Panel>
        </div>
        <Panel title="Trade terms">
          <dl className="divide-y divide-[#eef1f5]">
            {terms.map((t) => (
              <div key={t.label} className="flex justify-between gap-4 px-5 py-3 text-sm">
                <dt className="text-muted">{t.label}</dt>
                <dd className="text-right font-medium text-ink tabular-nums">{t.value}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-[#e2e6ec] px-5 py-4 text-[13px]/5 text-muted">
            To change your terms or credit limit, email{" "}
            <a href={`mailto:${siteConfig.contact.tradeEmail}`} className="font-semibold text-navy underline underline-offset-2">
              {siteConfig.contact.tradeEmail}
            </a>
          </p>
        </Panel>
      </div>
    </>
  );
}

export default function TradeAccountSettingsPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Account />
    </Suspense>
  );
}
