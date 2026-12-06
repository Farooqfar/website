"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, type FormEvent } from "react";
import { FormAlert, TextField, errorMessage, fieldErrors, firstError } from "@/components/forms/FormKit";
import { OrderStatusBadge } from "@/components/portal/PortalUI";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useApiMutation } from "@/hooks/useShop";
import { formatDate } from "@/lib/format";
import type { OrderStatus } from "@/lib/store/types";

type Tracked = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  statusLabel: string;
  items: number;
  shippingMethod: string;
  destination: string;
  tracking: { carrier: string; number: string } | null;
  timeline: { at: string; label: string; note?: string }[];
  signedInOrder: boolean;
};

// The journey a parcel takes, for the progress line
const stages: { label: string; reached: OrderStatus[] }[] = [
  { label: "Order placed", reached: ["awaiting_payment", "paid", "processing", "on_account", "shipped", "delivered"] },
  { label: "Packing", reached: ["paid", "processing", "on_account", "shipped", "delivered"] },
  { label: "On its way", reached: ["shipped", "delivered"] },
  { label: "Delivered", reached: ["delivered"] },
];

export default function TrackOrderForm() {
  const params = useSearchParams();
  const track = useApiMutation<{ order: string; email: string }, Tracked>("POST", "/api/orders/track");
  const errors = fieldErrors(track.error);
  const resultRef = useRef<HTMLDivElement>(null);
  const result = track.data;

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    track.mutate({ order: String(form.get("order") ?? "").trim(), email: String(form.get("email") ?? "").trim() });
  }

  const stopped = result && (result.status === "cancelled" || result.status === "refunded");
  const reached = result ? stages.filter((s) => s.reached.includes(result.status)).length : 0;

  return (
    <div className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-16">
      <form onSubmit={onSubmit} noValidate className="grid h-fit gap-5 border border-[#e2e6ec] p-6">
        {track.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(track.error)}</FormAlert>}
        <TextField
          label="Order number"
          name="order"
          defaultValue={params.get("order") ?? ""}
          placeholder="AN-10482"
          autoComplete="off"
          spellCheck={false}
          required
          error={firstError(errors, "order")}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          hint="The email you used at checkout"
          error={firstError(errors, "email")}
        />
        <Button type="submit" size="md" loading={track.isPending} className="w-full">
          <Icon name="search" size={18} />
          Find my order
        </Button>
        <p className="text-[13px]/5 text-muted">
          Have an account?{" "}
          <Link href="/account/login?next=%2Faccount%2Forders" className="font-semibold text-navy hover:underline">
            Sign in
          </Link>{" "}
          to see every order.
        </p>
      </form>

      <div ref={resultRef} tabIndex={-1} aria-live="polite" className="outline-none">
        {!result ? (
          <div className="grid h-full min-h-60 place-items-center border border-dashed border-[#d5dce6] px-6 py-12 text-center">
            <div>
              <Icon name="delivery" size={28} className="mx-auto text-navy" />
              <p className="mt-3 text-sm/6 text-muted">Your order&apos;s progress shows here.</p>
            </div>
          </div>
        ) : (
          <div key={result.id} className="animate-[search-pop_0.35s_ease-out] border border-[#e2e6ec]">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e6ec] p-6">
              <div>
                <h2 className="text-xl/7 font-light text-navy">Order {result.id}</h2>
                <p className="mt-1 text-[13px]/5 text-muted tabular-nums">
                  Placed {formatDate(result.createdAt)} · {result.items} {result.items === 1 ? "item" : "items"} · to {result.destination}
                </p>
              </div>
              <OrderStatusBadge status={result.status} />
            </div>

            {!stopped && (
              <ol className="grid grid-cols-4 gap-2 border-b border-[#e2e6ec] px-6 py-6">
                {stages.map((s, i) => {
                  const done = i < reached;
                  return (
                    <li key={s.label} className="text-center">
                      <span className={`mx-auto block h-1 ${done ? "bg-navy" : "bg-[#e2e6ec]"} transition-colors duration-500`} style={{ transitionDelay: `${i * 120}ms` }} />
                      <span className={`mt-2 block text-xs/4 ${done ? "font-semibold text-navy" : "text-muted"}`}>{s.label}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <div>
                <h3 className="text-[13px]/5 font-medium text-navy">Delivery</h3>
                <p className="mt-1 text-[13px]/5 text-body">{result.shippingMethod}</p>
                {result.tracking ? (
                  <p className="mt-2 inline-flex items-center gap-2 bg-[#f2f4f7] px-3 py-2 text-[13px] text-navy">
                    <Icon name="delivery" size={16} />
                    {result.tracking.carrier} <span className="font-semibold tabular-nums">{result.tracking.number}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[13px]/5 text-muted">The tracking number appears here when the parcel leaves us.</p>
                )}
              </div>
              <div>
                <h3 className="text-[13px]/5 font-medium text-navy">History</h3>
                <ol className="mt-1 space-y-1.5">
                  {[...result.timeline].reverse().map((t, i) => (
                    <li key={`${t.at}-${i}`} className="text-[13px]/5">
                      <span className="text-ink">{t.label}</span>
                      <span className="text-muted tabular-nums"> · {formatDate(t.at)}</span>
                      {t.note && <span className="block text-xs text-muted">{t.note}</span>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            {result.signedInOrder && (
              <p className="border-t border-[#e2e6ec] px-6 py-4 text-[13px]/5 text-muted">
                <Link href="/account/login" className="font-semibold text-navy hover:underline">
                  Sign in
                </Link>{" "}
                for the invoice and to reorder.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
