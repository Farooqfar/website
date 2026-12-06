import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressBook, DetailsForm, SignOutButton } from "@/components/portal/AccountSettings";
import { Panel, PortalHeader, PortalSkeleton } from "@/components/portal/PortalUI";
import { requireCustomerPage } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Details and addresses" };

async function Details() {
  const c = await requireCustomerPage("/account/details");
  return (
    <>
      <PortalHeader title="Details and addresses" text="Your contact details and where we deliver." actions={<SignOutButton />} />
      <div className="mt-8 space-y-8">
        <Panel title="Your details">
          <div className="p-5 sm:p-6">
            <DetailsForm details={{ name: c.name, email: c.email, phone: c.phone, company: c.company, marketing: c.marketing, type: c.type }} />
          </div>
        </Panel>
        <Panel title="Addresses">
          <div className="p-5 sm:p-6">
            <AddressBook initial={c.addresses} />
          </div>
        </Panel>
      </div>
    </>
  );
}

export default function AccountDetailsPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Details />
    </Suspense>
  );
}
