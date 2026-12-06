"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ClickSpark from "@/components/reactbits/ClickSpark";
import Magnet from "@/components/reactbits/Magnet";
import ChoicePicker, { defaultChoices } from "@/components/product/ChoicePicker";
import Configurator, { type ConfiguratorErrors } from "@/components/product/Configurator";
import QuoteButton from "@/components/product/QuoteButton";
import TierTable from "@/components/product/TierTable";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Select from "@/components/ui/Select";
import Stars from "@/components/ui/Stars";
import { useAddToBasket, useCompare, usePreferences, useSession, useToggleSaved } from "@/hooks/useShop";
import { useHydrated } from "@/hooks/useHydrated";
import { ApiRequestError } from "@/lib/api/client";
import { choiceExtra, lineTotalFor, priceTiers, savingFor, unitPriceFor, withExtra, withVat } from "@/lib/catalog/pricing";
import type { Product } from "@/lib/catalog/types";
import { madeToOrderProducts } from "@/config/made-to-order";
import { formatPrice, formatShortDate, quantityWithUnit, unitPlural } from "@/lib/format";
import { gsap, useGSAP } from "@/lib/gsap";
import { deliveryRegions, MAX_QUANTITY, type DeliveryRegion, type Selection } from "@/lib/session/types";
import { flyToBasket } from "@/lib/ui/fly";
import { toast } from "@/lib/ui/toast";

const ZIP_REQUIRED: (keyof Selection)[] = ["colour", "rollWidth", "rollQuantity", "slider"];

// Dates depend on today, so they're worked out in the browser after
// hydration (the page itself is prerendered).
function arrivalWindow(leadWeeks: [number, number], extraWeeks: number) {
  const day = 86_400_000;
  const now = Date.now();
  const from = new Date(now + (leadWeeks[0] + extraWeeks) * 7 * day + 2 * day);
  const to = new Date(now + (leadWeeks[1] + extraWeeks) * 7 * day + 4 * day);
  return `${formatShortDate(from)} – ${formatShortDate(to)}`;
}

// Everything right of the gallery on the product page design: title, price,
// VAT switch, volume pricing, the two-step configurator, quantity, delivery
// estimate, totals and the actions.
export default function BuyBox({ product }: { product: Product }) {
  const router = useRouter();
  const hydrated = useHydrated();
  // Made-to-order products link to the specification form for their range
  const mtoSlug = product.madeToOrder
    ? madeToOrderProducts.find((p) => p.categorySlug === product.categorySlug)?.slug
    : undefined;
  const { data: session } = useSession();
  const preferences = usePreferences();
  const addToBasket = useAddToBasket();
  const toggleSaved = useToggleSaved();
  const compare = useCompare();

  const [quantity, setQuantity] = useState(product.minOrder);
  const [quantityText, setQuantityText] = useState(String(product.minOrder));
  const [selection, setSelection] = useState<Selection>(
    product.options ? { colour: product.options.colours[0]?.code } : defaultChoices(product.choices),
  );
  const [errors, setErrors] = useState<ConfiguratorErrors>({});
  const addButton = useRef<HTMLDivElement>(null);
  const totalRef = useRef<HTMLParagraphElement>(null);

  const inc = session?.preferences.vat === "inc";
  const region: DeliveryRegion = session?.preferences.region ?? "uk";
  const saved = session?.saved.includes(product.slug) ?? false;
  const comparing = session?.compare.some((p) => p.slug === product.slug) ?? false;

  const money = (n: number) => formatPrice(inc ? withVat(n) : n);
  // Approved trade accounts see their price list; the basket uses the same
  const account = session?.account;
  // A wider tape or a longer cone adds its extra to every tier
  const tiers = priceTiers(withExtra(product.tiers, choiceExtra(product.choices, selection)), account?.discount ?? 0);
  const unitPrice = unitPriceFor(tiers, quantity);
  const total = lineTotalFor(tiers, quantity);
  const saving = savingFor(tiers, quantity);
  const vatLabel = inc ? "inc. VAT" : "ex. VAT";

  // Total "ticks" when it changes
  useGSAP(
    () => {
      if (!totalRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(totalRef.current, { y: -4, autoAlpha: 0.4 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: "power2.out" });
    },
    { dependencies: [total, inc] },
  );

  const [arrival, setArrival] = useState<string | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const id = window.requestAnimationFrame(() =>
      setArrival(arrivalWindow(product.leadTimeWeeks, deliveryRegions[region].extraWeeks)),
    );
    return () => window.cancelAnimationFrame(id);
  }, [hydrated, region, product.leadTimeWeeks]);

  const setQty = (next: number) => {
    const clamped = Math.min(Math.max(Math.round(next), product.minOrder), MAX_QUANTITY);
    setQuantity(clamped);
    setQuantityText(String(clamped));
  };

  const changeSelection = (key: keyof Selection, value: string) => {
    setSelection((s) => ({ ...s, [key]: value || undefined }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const required: (keyof Selection)[] = product.options
    ? ZIP_REQUIRED
    : (product.choices?.groups.filter((g) => g.required).map((g) => g.key) ?? []);

  const checkOptions = () => {
    if (!required.length) return true;
    const missing: ConfiguratorErrors = {};
    for (const key of required) if (!selection[key]) missing[key] = "Choose an option";
    setErrors(missing);
    const first = Object.keys(missing)[0];
    if (first) {
      document.getElementById(`option-${first}`)?.focus();
      toast.error(product.options ? "Choose the zip options first" : "Choose the options first");
      return false;
    }
    return true;
  };

  const add = (then?: () => void) => {
    if (!checkOptions()) return;
    addToBasket.mutate(
      { slug: product.slug, quantity, selection },
      {
        onSuccess: () => {
          if (addButton.current) flyToBasket(addButton.current, product.image.src);
          if (then) then();
          else toast.success(`Added ${quantityWithUnit(quantity, product.unit)} to your basket.`, { label: "View basket", href: "/basket" });
        },
        onError: (error) => {
          if (error instanceof ApiRequestError && error.fields) {
            setErrors(Object.fromEntries(Object.entries(error.fields).map(([k, v]) => [k, v?.[0]])));
          }
          toast.error(error.message);
        },
      },
    );
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch {
      // Cancelled by the user: nothing to do
    }
  };

  return (
    <div className="min-w-0">
      <p className="text-[13px]/5 text-gray-600">{product.brandLine}</p>
      <h1 className="mt-1.5 text-[26px]/[1.25] font-semibold text-black sm:text-[32px]/[1.25]">{product.name}</h1>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-5">
        {product.rating.count > 0 ? (
          <a href="#reviews" className="flex items-center gap-2 text-[13px]">
            <Stars rating={product.rating.average} />
            <span className="font-semibold text-black">{product.rating.average.toFixed(1)}</span>
            <span className="text-gray-600 underline underline-offset-2 hover:text-black">
              ({product.rating.count} reviews)
            </span>
          </a>
        ) : (
          <span className="text-[13px] text-gray-500">No reviews yet</span>
        )}
        <p className="text-[13px] text-gray-600">SKU: {product.sku}</p>
      </div>

      {/* Price and VAT switch */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-baseline gap-2">
          <span className="text-[28px]/none font-bold text-black tabular-nums">from {money(tiers[tiers.length - 1].price)}</span>
          <span className="text-[13px] text-gray-600">per unit · {inc ? "Inc. VAT" : "Ex. VAT"}</span>
        </p>
        <div role="radiogroup" aria-label="Show prices" className="inline-flex border border-gray-200 bg-gray-50 p-0.5">
          {(["ex", "inc"] as const).map((mode) => {
            const on = (session?.preferences.vat ?? "ex") === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && preferences.mutate({ vat: mode }, { onError: (e) => toast.error(e.message) })}
                className={`h-8 px-3 text-[13px] transition-colors ${
                  on ? "border border-gray-200 bg-white text-black" : "text-gray-500 hover:text-black"
                }`}
              >
                {mode === "ex" ? "Ex. VAT" : "Inc. VAT"}
              </button>
            );
          })}
        </div>
      </div>
      {account?.discount ? (
        <p className="mt-3 inline-flex items-center gap-2 bg-[#eef2f7] px-2.5 py-1 text-[13px] font-medium text-navy">
          <Icon name="tag" size={16} />
          Your trade prices{account.company ? ` for ${account.company}` : ""}
        </p>
      ) : (
        <p className="mt-3 text-[13px] text-gray-600">
          Trade customer?{" "}
          <Link href="/trade/login" className="text-black underline underline-offset-2 hover:text-navy">
            Log in for wholesale pricing
          </Link>
        </p>
      )}

      {/* Volume pricing */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center justify-between text-[13px]">
          <p className="font-medium text-black">Volume pricing</p>
          {saving > 0 && <p className="font-medium text-navy tabular-nums">You save {money(saving)}</p>}
        </div>
        <TierTable tiers={tiers} quantity={quantity} minOrder={product.minOrder} inc={inc} onPick={setQty} />
      </div>

      {product.options && (
        <Configurator options={product.options} selection={selection} errors={errors} onChange={changeSelection} />
      )}
      {product.choices && (
        <ChoicePicker choices={product.choices} selection={selection} errors={errors} onChange={changeSelection} extraLabel={(n) => `+${money(n)}`} />
      )}

      {/* Quantity */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center justify-between text-[13px]">
          <label htmlFor="quantity" className="font-medium text-black">
            Order quantity ({unitPlural(product.unit)})
          </label>
          <p className="text-gray-600">Minimum order: {quantityWithUnit(product.minOrder, product.unit)}</p>
        </div>
        <div className="inline-flex h-10.5 items-center border border-gray-200">
          <button
            type="button"
            onClick={() => setQty(quantity - 1)}
            disabled={quantity <= product.minOrder}
            aria-label="Decrease quantity"
            className="grid h-full w-11 place-items-center text-black transition-colors hover:bg-gray-50 disabled:text-gray-300"
          >
            <Icon name="minus" size={16} />
          </button>
          <input
            id="quantity"
            inputMode="numeric"
            value={quantityText}
            onChange={(e) => {
              const text = e.target.value.replace(/\D/g, "").slice(0, 6);
              setQuantityText(text);
              const n = Number.parseInt(text, 10);
              if (Number.isFinite(n) && n >= product.minOrder) setQuantity(Math.min(n, MAX_QUANTITY));
            }}
            onBlur={() => setQty(Number.parseInt(quantityText, 10) || product.minOrder)}
            className="h-full w-14 text-center text-sm text-black tabular-nums outline-none"
          />
          <button
            type="button"
            onClick={() => setQty(quantity + 1)}
            aria-label="Increase quantity"
            className="grid h-full w-11 place-items-center text-black transition-colors hover:bg-gray-50"
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>

      {/* Delivery */}
      <div className="mt-6 bg-gray-100 px-4 py-4.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-[13px] font-medium text-black">
            <span aria-hidden="true" className="size-2 bg-navy" />
            {product.madeToOrder
              ? `Made to order · Ships in ${product.leadTimeWeeks[0]}–${product.leadTimeWeeks[1]} weeks`
              : "In stock · Dispatched next working day"}
          </p>
          <Select
            aria-label="Delivery destination"
            value={region}
            onChange={(e) => preferences.mutate({ region: e.target.value as DeliveryRegion })}
            wrapperClassName="w-40"
            className="h-9 text-[13px]"
          >
            {Object.entries(deliveryRegions).map(([value, r]) => (
              <option key={value} value={value}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
        <p className="mt-2.5 text-xs text-gray-600">
          Estimated {region === "uk" ? "UK " : ""}arrival: <span className="tabular-nums">{arrival ?? "…"}</span>
        </p>
        {mtoSlug && (
          <p className="mt-3 border-t border-gray-200 pt-3 text-xs text-gray-600">
            Need another length or colour?{" "}
            <Link
              href={`/made-to-order/${mtoSlug}?product=${product.slug}#spec`}
              className="font-semibold text-navy underline underline-offset-2 hover:no-underline"
            >
              Send your specification
            </Link>
          </p>
        )}
      </div>

      {/* Totals */}
      <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-gray-200 pt-4">
        <p className="text-sm text-gray-600 tabular-nums">
          {quantityWithUnit(quantity, product.unit)} × {money(unitPrice)} {vatLabel}
        </p>
        <p ref={totalRef} className="text-[15px] font-bold text-black tabular-nums" aria-live="polite">
          Total: {money(total)}
        </p>
      </div>

      {/* Actions */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Magnet magnetStrength={8} maxOffset={6} padding={40} wrapperClassName="block" innerClassName="block">
          <ClickSpark sparkColor={["#0b2a5b", "#3d74c6"]} sparkCount={10} sparkRadius={34} className="block">
            <div ref={addButton}>
              <Button className="w-full" loading={addToBasket.isPending} onClick={() => add()}>
                Add to basket
              </Button>
            </div>
          </ClickSpark>
        </Magnet>
        <Magnet magnetStrength={8} maxOffset={6} padding={40} wrapperClassName="block" innerClassName="block">
          <ClickSpark sparkColor="#0b2a5b" sparkCount={8} sparkRadius={30} className="block">
            <Button
              variant="secondary"
              className="w-full"
              disabled={addToBasket.isPending}
              onClick={() => add(() => router.push("/basket"))}
            >
              Buy now
            </Button>
          </ClickSpark>
        </Magnet>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <QuoteButton product={product} quantity={quantity} selection={selection} />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-pressed={saved}
            onClick={() =>
              toggleSaved.mutate(
                { slug: product.slug },
                {
                  onSuccess: (s) => toast.success(s.saved.includes(product.slug) ? "Saved to your list" : "Removed from your list"),
                  onError: (e) => toast.error(e.message),
                },
              )
            }
          >
            <Icon name={saved ? "heartFilled" : "heart"} size={16} className={saved ? "text-navy" : ""} />
            {saved ? "Saved" : "Save to list"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={comparing}
            onClick={() =>
              compare.mutate(
                comparing
                  ? { action: "remove", slug: product.slug }
                  : {
                      action: "add",
                      slug: product.slug,
                      product: {
                        slug: product.slug,
                        name: product.name,
                        brand: product.brand,
                        image: product.image,
                        price: product.price,
                        fromPrice: product.fromPrice,
                        unit: product.unit,
                        categorySlug: product.categorySlug,
                        collectionSlug: product.collectionSlug,
                        madeToOrder: product.madeToOrder,
                      },
                    },
                { onError: (e) => toast.error(e.message) },
              )
            }
          >
            <Icon name={comparing ? "check" : "compare"} size={16} className={comparing ? "text-navy" : ""} />
            {comparing ? "Comparing" : "Compare"}
          </Button>
          <Button variant="outline" size="sm" className="w-9 px-0!" aria-label="Share this product" onClick={share}>
            <Icon name="share" size={16} />
          </Button>
        </div>
      </div>

      {product.options && (
        <p className="mt-6 text-xs">
          <Link href="/products/ykk-tape-shade-card" className="text-navy underline underline-offset-2 hover:text-black">
            Need an exact shade? Order YKK colour card
          </Link>
        </p>
      )}
      {product.choices?.groups.some((g) => g.key === "colour") && (
        <p className="mt-6 text-xs">
          <Link href="/collections/master-colour-cards" className="text-navy underline underline-offset-2 hover:text-black">
            Need an exact shade? Order a colour card
          </Link>
        </p>
      )}
    </div>
  );
}
