"use client";

import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useRemoveBasketLine, useSession, useUpdateBasketLine } from "@/hooks/useShop";
import { formatPrice, quantityWithUnit } from "@/lib/format";
import { toast } from "@/lib/ui/toast";

// Basket. Not part of the approved designs yet, so it stays plain and uses
// the same parts as the product page; "Checkout" goes to /checkout. Quantities and removals go through
// PATCH and DELETE /api/basket; prices always come back from the server.
export default function BasketView() {
  const { data, isPending, error, refetch } = useSession();
  const update = useUpdateBasketLine();
  const remove = useRemoveBasketLine();

  if (isPending) {
    return (
      <div aria-hidden="true" className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="h-64 animate-pulse bg-gray-100" />
        <div className="h-56 animate-pulse bg-gray-100" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div role="alert" className="border border-gray-200 px-6 py-12 text-center text-sm text-gray-700">
        We couldn&apos;t load your basket.{" "}
        <button type="button" onClick={() => refetch()} className="font-medium text-navy underline underline-offset-2">
          Try again
        </button>
      </div>
    );
  }

  const { basket } = data;
  if (basket.lines.length === 0) {
    return (
      <div className="border border-gray-200 px-6 py-16 text-center">
        <p className="text-base font-semibold text-black">Your basket is empty</p>
        <p className="mt-2 text-sm text-gray-600">Browse YKK zips, threads and fasteners to get started.</p>
        <Button href="/collections/ykk-zips" size="md" className="mt-6">
          Shop YKK zips
        </Button>
      </div>
    );
  }

  const change = (lineId: string, quantity: number) =>
    update.mutate({ lineId, quantity }, { onError: (e) => toast.error(e.message) });

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <ul className="divide-y divide-gray-200 border-y border-gray-200">
        {basket.lines.map((line) => (
          <li key={line.id} className="grid grid-cols-[88px_1fr] gap-4 py-5 sm:grid-cols-[112px_1fr_auto] sm:gap-6">
            <Link href={`/products/${line.slug}`} className="relative block aspect-square bg-[#f5f5f7]">
              <Image src={line.image.src} alt="" fill sizes="112px" className="object-cover" />
            </Link>
            <div className="min-w-0">
              <Link href={`/products/${line.slug}`} className="text-sm font-semibold text-black hover:underline">
                {line.name}
              </Link>
              {line.details.length > 0 && (
                <ul className="mt-1.5 space-y-0.5 text-xs text-gray-600">
                  {line.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-gray-600 tabular-nums">
                {quantityWithUnit(line.quantity, line.unit)} × {formatPrice(line.unitPrice)} ex. VAT
              </p>
              <div className="mt-3 flex items-center gap-4">
                <div className="inline-flex h-9 items-center border border-gray-200">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${line.name}`}
                    onClick={() => change(line.id, line.quantity - 1)}
                    className="grid h-full w-9 place-items-center hover:bg-gray-50"
                  >
                    <Icon name="minus" size={14} />
                  </button>
                  <span className="w-12 text-center text-sm tabular-nums" aria-live="polite">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${line.name}`}
                    onClick={() => change(line.id, line.quantity + 1)}
                    className="grid h-full w-9 place-items-center hover:bg-gray-50"
                  >
                    <Icon name="plus" size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    remove.mutate(
                      { lineId: line.id },
                      { onSuccess: () => toast.info(`Removed ${line.name}`), onError: (e) => toast.error(e.message) },
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-gray-600 hover:text-black"
                >
                  <Icon name="trash" size={14} />
                  Remove
                </button>
              </div>
            </div>
            <p className="col-start-2 text-sm font-semibold text-black tabular-nums sm:col-start-3 sm:text-right">
              {formatPrice(line.lineTotal)}
            </p>
          </li>
        ))}
      </ul>

      <aside className="h-fit bg-gray-100 p-6 lg:sticky lg:top-6">
        <h2 className="text-base font-semibold text-black">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm text-gray-700">
          <div className="flex justify-between">
            <dt>Subtotal (ex. VAT)</dt>
            <dd className="tabular-nums">{formatPrice(basket.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>VAT (20%)</dt>
            <dd className="tabular-nums">{formatPrice(basket.vat)}</dd>
          </div>
          <div className="flex justify-between border-t border-gray-300 pt-3 text-base font-semibold text-black">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(basket.total)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-gray-500">Delivery and any discount code are added at checkout.</p>
        <Button href="/checkout" className="mt-6 w-full" arrow>
          Checkout
        </Button>
        <p className="mt-3 flex items-center gap-2 text-xs/5 text-gray-600">
          <Icon name="lock" size={14} className="shrink-0 text-navy" />
          Pay by card, PayPal, bank transfer or on a trade account
        </p>
      </aside>
    </div>
  );
}
