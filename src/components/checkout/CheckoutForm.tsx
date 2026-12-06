"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import AddressFields, { AddressLines, readAddress } from "@/components/checkout/AddressFields";
import OrderSummary from "@/components/checkout/OrderSummary";
import { Checkbox, ChoiceCard, FormAlert, TextArea, TextField, errorMessage, fieldErrors, firstError } from "@/components/forms/FormKit";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import { useCheckoutTotals } from "@/hooks/useCheckoutTotals";
import { useAuth, useSession, useSessionApi } from "@/hooks/useShop";
import { ApiRequestError } from "@/lib/api/client";
import type { CheckoutQuote } from "@/lib/checkout/types";
import { formatPrice } from "@/lib/format";
import { countryName } from "@/lib/geo/countries";
import type { SessionState } from "@/lib/session/types";
import { paymentLabels, type Address, type CustomerStatus, type PaymentMethod } from "@/lib/store/types";

export type CheckoutCustomer = {
  name: string;
  email: string;
  company?: string;
  type: "retail" | "trade";
  status: CustomerStatus;
  terms: "card" | "30-days";
  addresses: Address[];
} | null;

type PlaceBody = {
  email: string;
  marketing?: boolean;
  shipping: Address;
  billingSame: boolean;
  billing?: Address;
  rateId: string;
  payment: PaymentMethod;
  coupon?: string;
  poNumber?: string;
  notes?: string;
  terms: boolean;
  website?: string;
};
type PlaceResult = SessionState & { orderId: string; redirect: string };

const paymentCopy: Record<PaymentMethod, { icon: IconName; text: string }> = {
  account: { icon: "bill", text: "Added to your account. The invoice is due 30 days after the order" },
  card: { icon: "card", text: "Debit or credit card" },
  apple_pay: { icon: "smartphone", text: "Confirm with Face ID or Touch ID" },
  google_pay: { icon: "smartphone", text: "Pay with a card saved to your Google account" },
  paypal: { icon: "wallet", text: "Confirm the payment in your PayPal account" },
  bank_transfer: { icon: "bankTransfer", text: "We dispatch once your payment arrives" },
};

function Section({ step, title, action, children }: { step: number; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section
      aria-labelledby={`step-${step}`}
      style={{ animationDelay: `${(step - 1) * 70}ms` }}
      className={`motion-load animate-[rise-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] ${step > 1 ? "border-t border-[#e2e6ec] pt-8" : ""}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`step-${step}`} className="flex items-center gap-3 text-xl/7 font-light text-navy">
          <span aria-hidden="true" className="grid size-7 place-items-center bg-navy text-xs font-semibold text-white tabular-nums">
            {step}
          </span>
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function payLabel(method: PaymentMethod | undefined, total: number) {
  const amount = formatPrice(total);
  switch (method) {
    case "account":
      return `Place order on account · ${amount}`;
    case "bank_transfer":
      return `Place order · ${amount}`;
    case "apple_pay":
      return `Pay ${amount} with Apple Pay`;
    case "google_pay":
      return `Pay ${amount} with Google Pay`;
    case "paypal":
      return `Pay ${amount} with PayPal`;
    default:
      return `Pay ${amount}`;
  }
}

// Why the order can't be placed yet, if anything stops it
function blocker(quote: CheckoutQuote | undefined, payment: PaymentMethod | undefined): string | null {
  if (!quote) return null;
  if (!quote.deliverable) return `We can't deliver to ${quote.countryName} online yet. Contact us and we'll quote delivery.`;
  if (!quote.minOrder.met)
    return `The minimum order is ${formatPrice(quote.minOrder.value)} ex. VAT. Add ${formatPrice(quote.minOrder.value - quote.subtotal)} more to check out.`;
  if (!payment) return "No payment method is available for this order. Contact us and we'll arrange it.";
  return null;
}

export default function CheckoutForm({ customer, dispatchCutOff }: { customer: CheckoutCustomer; dispatchCutOff: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const saved = customer?.addresses ?? [];
  const [addressIndex, setAddressIndex] = useState<number | "new">(saved.length ? 0 : "new");
  const [newCountry, setNewCountry] = useState(saved[0]?.country ?? "GB");
  const [rateId, setRateId] = useState<string>();
  const [coupon, setCoupon] = useState<string>();
  const [couponEmail, setCouponEmail] = useState<string>();
  const [payment, setPayment] = useState<PaymentMethod>();
  const [billingSame, setBillingSame] = useState(true);
  const [billingCountry, setBillingCountry] = useState("GB");

  const shipCountry = addressIndex === "new" ? newCountry : (saved[addressIndex]?.country ?? "GB");
  const totals = useCheckoutTotals({ country: shipCountry, rateId, coupon, email: couponEmail });
  const quote = totals.data;
  const available = quote?.payments.filter((p) => p.available) ?? [];
  const chosenPayment = payment && available.some((p) => p.method === payment) ? payment : available[0]?.method;

  const place = useSessionApi<PlaceBody, PlaceResult>("POST", "/api/checkout");
  const logout = useAuth<Record<string, never>>("/api/auth/logout");
  const errors = fieldErrors(place.error);
  const stop = blocker(quote, chosenPayment);
  const trade = customer?.type === "trade" && customer.status === "active";

  // After a failed attempt, take the shopper to the first thing to fix
  useEffect(() => {
    if (!place.error) return;
    if (place.error instanceof ApiRequestError && place.error.code === "rates_changed") void totals.refetch();
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (field ?? alertRef.current)?.focus();
    (field ?? alertRef.current)?.scrollIntoView({ block: "center", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.error]);

  if (!session) return <div aria-hidden="true" className="mt-8 h-96 animate-pulse bg-[#f2f4f7]" />;
  const basket = session.basket;
  if (basket.lines.length === 0 && !place.isSuccess) {
    return (
      <div className="mt-10 border border-[#e2e6ec] px-6 py-16 text-center">
        <p className="text-2xl/8 font-light text-navy">Your basket is empty</p>
        <Button href="/products" size="md" className="mt-6">
          Browse products
        </Button>
      </div>
    );
  }

  function applyCoupon(code: string) {
    const email = (formRef.current?.elements.namedItem("email") as HTMLInputElement | null)?.value.trim();
    setCouponEmail(email && email.includes("@") ? email.toLowerCase() : undefined);
    setCoupon(code);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote?.rateId || !chosenPayment || stop) return;
    const form = new FormData(event.currentTarget);
    const text = (n: string) => String(form.get(n) ?? "").trim();
    const shipping = addressIndex === "new" ? readAddress(form, "shipping", newCountry) : saved[addressIndex];
    place.mutate(
      {
        email: customer?.email ?? text("email"),
        marketing: form.get("marketing") === "on" || undefined,
        shipping,
        billingSame,
        billing: billingSame ? undefined : readAddress(form, "billing", billingCountry),
        rateId: quote.rateId,
        payment: chosenPayment,
        coupon: quote.coupon?.code,
        poNumber: text("poNumber") || undefined,
        notes: text("notes") || undefined,
        terms: form.get("terms") === "on",
        website: text("website"),
      },
      { onSuccess: (result) => router.push(result.redirect) },
    );
  }

  const busy = place.isPending || place.isSuccess;
  const generalError = place.isError && !Object.keys(errors).length ? errorMessage(place.error) : null;
  const chosenOption = quote?.payments.find((p) => p.method === chosenPayment);

  return (
    <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-20">
      <div className="lg:sticky lg:top-8 lg:order-2 lg:self-start">
        <OrderSummary
          basket={basket}
          quote={quote}
          updating={totals.isFetching}
          priceNote={trade ? "Ex. VAT, your trade prices" : undefined}
          coupon={{ applied: coupon, onApply: applyCoupon, onRemove: () => setCoupon(undefined) }}
        />
        <ul className="mt-5 hidden space-y-2.5 text-[13px]/5 text-muted lg:block">
          <li className="flex items-start gap-2.5">
            <Icon name="lock" size={16} className="mt-0.5 shrink-0 text-navy" />
            Your details travel over an encrypted connection
          </li>
          <li className="flex items-start gap-2.5">
            <Icon name="delivery" size={16} className="mt-0.5 shrink-0 text-navy" />
            Stock orders placed by {dispatchCutOff} on a working day leave the same day
          </li>
          <li className="flex items-start gap-2.5">
            <Icon name="chat" size={16} className="mt-0.5 shrink-0 text-navy" />
            <span>
              Questions about large or made-to-order quantities?{" "}
              <Link href="/contact?topic=quote" className="font-medium text-navy hover:underline">
                Ask for a quote
              </Link>
            </span>
          </li>
        </ul>
      </div>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-10 lg:order-1" aria-describedby={generalError ? "checkout-error" : undefined}>
        {generalError && (
          <div ref={alertRef} tabIndex={-1} id="checkout-error" className="outline-none">
            <FormAlert>{generalError}</FormAlert>
          </div>
        )}

        {/* 1. Contact */}
        <Section
          step={1}
          title="Contact"
          action={
            !customer && (
              <p className="text-[13px] text-muted">
                Have an account?{" "}
                <Link href="/account/login?next=%2Fcheckout" className="font-semibold text-navy hover:underline">
                  Sign in
                </Link>
              </p>
            )
          }
        >
          {customer ? (
            <div className="flex flex-wrap items-start justify-between gap-4 border border-[#e2e6ec] bg-[#fafbfc] p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-sm font-semibold text-white">
                  {customer.name.charAt(0)}
                </span>
                <div className="text-sm/5">
                  <p className="font-semibold text-navy">{customer.name}</p>
                  <p className="text-muted">{customer.email}</p>
                  {customer.company && <p className="text-muted">{customer.company}</p>}
                  {customer.type === "trade" && customer.status === "pending" && (
                    <p className="mt-1.5 text-xs/5 text-amber-800">Your trade account is being reviewed, so this order uses retail prices.</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={logout.isPending}
                onClick={() => logout.mutate({}, { onSuccess: () => router.refresh() })}
                className="text-[13px] font-medium text-muted hover:text-navy hover:underline disabled:opacity-50"
              >
                Not you? Sign out
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              <TextField
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                required
                hint="For your order confirmation and delivery updates"
                error={firstError(errors, "email")}
              />
              <Checkbox name="marketing" label="Email me about new products and offers" />
              <p className="flex items-start gap-2 bg-[#f4f7fb] px-3.5 py-3 text-[13px]/5 text-navy">
                <Icon name="briefcase" size={16} className="mt-0.5 shrink-0" />
                <span>
                  Buying for a business?{" "}
                  <Link href="/trade/login?next=%2Fcheckout" className="font-semibold underline underline-offset-2">
                    Sign in to your trade account
                  </Link>{" "}
                  for trade prices and 30-day terms.
                </span>
              </p>
            </div>
          )}
        </Section>

        {/* 2. Delivery */}
        <Section step={2} title="Delivery">
          {saved.length > 0 && (
            <fieldset className="mb-6">
              <legend className="mb-3 text-[13px]/5 font-medium text-navy">Deliver to</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {saved.map((a, i) => (
                  <ChoiceCard
                    key={`${a.line1}-${a.postcode}-${i}`}
                    name="savedAddress"
                    value={String(i)}
                    checked={addressIndex === i}
                    onChange={() => setAddressIndex(i)}
                    title={a.name}
                    text={
                      <>
                        <AddressLines address={a} />
                        <br />
                        {countryName(a.country)}
                      </>
                    }
                  />
                ))}
                <ChoiceCard
                  name="savedAddress"
                  value="new"
                  checked={addressIndex === "new"}
                  onChange={() => setAddressIndex("new")}
                  title="A new address"
                  icon={<Icon name="plus" size={18} />}
                />
              </div>
            </fieldset>
          )}

          {addressIndex === "new" && (
            <div className={saved.length ? "animate-[search-pop_0.35s_ease-out]" : undefined}>
              <AddressFields section="shipping" country={newCountry} onCountry={setNewCountry} errors={errors} />
            </div>
          )}

          <fieldset className="mt-8">
            <legend className="mb-3 text-[13px]/5 font-medium text-navy">Delivery method</legend>
            {!quote ? (
              <div aria-hidden="true" className="grid gap-3">
                <div className="h-[74px] animate-pulse bg-[#f2f4f7]" />
                <div className="h-[74px] animate-pulse bg-[#f2f4f7]" />
              </div>
            ) : quote.deliverable ? (
              <div className="grid gap-3">
                {quote.rates.map((r) => (
                  <ChoiceCard
                    key={r.id}
                    name="rate"
                    value={r.id}
                    checked={quote.rateId === r.id}
                    onChange={setRateId}
                    title={r.label}
                    text={r.eta}
                    icon={<Icon name={r.id === "express" ? "clock" : "delivery"} size={20} />}
                    aside={
                      r.free ? (
                        <span className="flex flex-col items-end">
                          <span>Free</span>
                          <span className="text-xs font-normal text-muted line-through">{formatPrice(r.regular)}</span>
                        </span>
                      ) : (
                        formatPrice(r.price)
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <FormAlert tone="info">
                We don&apos;t deliver to {quote.countryName} online yet.{" "}
                <Link href="/contact?topic=quote" className="font-semibold underline">
                  Contact us
                </Link>{" "}
                and we&apos;ll quote delivery.
              </FormAlert>
            )}
            {firstError(errors, "rateId") && <p className="mt-2 text-[13px] text-red-700">{firstError(errors, "rateId")}</p>}
          </fieldset>

          <div className="mt-6">
            <TextArea
              label="Delivery notes"
              name="notes"
              optional
              rows={2}
              maxLength={500}
              placeholder="Goods-in hours, a unit number or where to leave the parcel"
              error={firstError(errors, "notes")}
            />
          </div>
        </Section>

        {/* 3. Billing */}
        <Section step={3} title="Billing address">
          <Checkbox
            name="billingSame"
            checked={billingSame}
            onChange={(e) => setBillingSame(e.target.checked)}
            label="Same as the delivery address"
          />
          {!billingSame && (
            <div className="mt-5 animate-[search-pop_0.35s_ease-out]">
              <AddressFields section="billing" country={billingCountry} onCountry={setBillingCountry} errors={errors} />
            </div>
          )}
        </Section>

        {/* 4. Payment */}
        <Section step={4} title="Payment">
          {quote?.testMode && (
            <p className="mb-4 flex items-start gap-2.5 border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px]/5 text-amber-900">
              <Icon name="info" size={16} className="mt-0.5 shrink-0" />
              Test mode: no card details are asked for and no money is taken. The payment provider is connected before launch.
            </p>
          )}
          <fieldset>
            <legend className="sr-only">How would you like to pay?</legend>
            {!quote ? (
              <div aria-hidden="true" className="grid gap-3">
                <div className="h-[74px] animate-pulse bg-[#f2f4f7]" />
                <div className="h-[74px] animate-pulse bg-[#f2f4f7]" />
              </div>
            ) : (
              <div className="grid gap-3">
                {quote.payments.map((p) => (
                  <ChoiceCard
                    key={p.method}
                    name="payment"
                    value={p.method}
                    checked={chosenPayment === p.method}
                    disabled={!p.available}
                    onChange={(v) => setPayment(v as PaymentMethod)}
                    title={p.method === "account" ? "Pay on account, 30 days" : paymentLabels[p.method]}
                    text={p.available ? paymentCopy[p.method].text : p.reason}
                    icon={<Icon name={paymentCopy[p.method].icon} size={20} />}
                    aside={
                      p.method === "account" && quote.credit && p.available ? (
                        <span className="text-xs font-medium text-muted">{formatPrice(quote.credit.available)} available</span>
                      ) : undefined
                    }
                  />
                ))}
              </div>
            )}
            {firstError(errors, "payment") && <p className="mt-2 text-[13px] text-red-700">{firstError(errors, "payment")}</p>}
          </fieldset>

          {chosenOption?.method === "bank_transfer" && (
            <p className="mt-4 animate-[search-pop_0.35s_ease-out] bg-[#f4f7fb] px-4 py-3 text-[13px]/5 text-navy">
              Pay the total by bank transfer using your order number as the reference. Our bank details are on your order
              confirmation.
            </p>
          )}
          {chosenOption?.method === "account" && quote?.credit && (
            <div className="mt-4 animate-[search-pop_0.35s_ease-out] bg-[#f4f7fb] px-4 py-3 text-[13px]/5 text-navy">
              <p>
                This order uses {formatPrice(quote.total)} of your {formatPrice(quote.credit.available)} available credit
                (limit {formatPrice(quote.credit.limit)}).
              </p>
              <div className="mt-2 h-1 bg-[#dfe6ef]">
                <div
                  className="h-full bg-navy"
                  style={{ width: `${Math.min(100, ((quote.credit.used + quote.total) / quote.credit.limit) * 100)}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <TextField
              label={trade ? "Purchase order number" : "Your reference"}
              name="poNumber"
              optional
              maxLength={40}
              autoComplete="off"
              hint="Printed on your invoice"
              error={firstError(errors, "poNumber")}
            />
          </div>
        </Section>

        {/* Place the order */}
        <div className="motion-load animate-[rise-in_0.5s_cubic-bezier(0.22,1,0.36,1)_280ms_both] space-y-5 border-t border-[#e2e6ec] pt-8">
          <Checkbox
            name="terms"
            error={firstError(errors, "terms")}
            label={
              <>
                I accept the{" "}
                <Link href="/terms" className="font-semibold text-navy underline underline-offset-2">
                  terms of sale
                </Link>{" "}
                and have read the{" "}
                <Link href="/privacy" className="font-semibold text-navy underline underline-offset-2">
                  privacy notice
                </Link>
              </>
            }
          />

          {stop && <FormAlert tone="info">{stop}</FormAlert>}

          <Button
            type="submit"
            size="lg"
            loading={busy}
            disabled={!quote || !!stop || totals.isFetching}
            className="w-full sm:w-auto sm:min-w-80"
          >
            <Icon name="lock" size={18} />
            {payLabel(chosenPayment, quote?.total ?? basket.total)}
          </Button>
          {totals.isFetching && <p className="text-xs text-muted" role="status">Updating your totals…</p>}
          {/* Honeypot: hidden from people, bots fill it in */}
          <div aria-hidden="true" className="hidden">
            <label>
              Website <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          {totals.isError && (
            <p className="text-[13px] text-red-700" role="alert">
              We couldn&apos;t work out the totals.{" "}
              <button type="button" onClick={() => totals.refetch()} className="font-semibold underline">
                Try again
              </button>
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
