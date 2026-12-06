"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useId, useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { FormAlert } from "@/components/forms/FormKit";
import { useSessionApi } from "@/hooks/useShop";
import { apiGet } from "@/lib/api/client";
import { lineTotalFor } from "@/lib/catalog/pricing";
import type { Image as Img, PriceTier, PriceUnit } from "@/lib/catalog/types";
import { formatPrice, quantityWithUnit } from "@/lib/format";
import type { SessionState } from "@/lib/session/types";
import { toast } from "@/lib/ui/toast";

type Row = { key: number; sku: string; quantity: string };
type Found = {
  sku: string;
  found: true;
  slug: string;
  name: string;
  image: Img;
  unit: PriceUnit;
  minOrder: number;
  needsOptions: boolean;
  tiers: PriceTier[];
  price: number;
};
type Lookup = { items: (Found | { sku: string; found: false })[] };
type RowState =
  | { kind: "empty" | "checking" | "unknown" | "missing" }
  | { kind: "options" | "noqty" | "below"; item: Found }
  | { kind: "ready"; item: Found; total: number };
type Result = SessionState & { added: { sku: string; name: string; quantity: number }[]; problems: { sku: string; message: string }[] };

let nextKey = 1;
const blankRow = (): Row => ({ key: nextKey++, sku: "", quantity: "" });

// "SKU, quantity" per line; commas, tabs or spaces between, as pasted from
// a spreadsheet. Lines that don't parse are returned so they can be shown.
function parseList(text: string) {
  const rows: Row[] = [];
  const bad: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z0-9][A-Za-z0-9._-]{1,59})[\s,;\t]+(\d{1,6})$/);
    if (m) rows.push({ key: nextKey++, sku: m[1].toUpperCase(), quantity: m[2] });
    else bad.push(line);
  }
  return { rows, bad };
}

// Quick order for trade accounts: type SKUs and quantities, or paste a
// list. Each SKU is checked as you type and shows the product with your
// trade price; "Add to basket" sends every valid line at once.
export default function QuickOrder({ suggestions }: { suggestions: { sku: string; name: string; slug: string }[] }) {
  const [rows, setRows] = useState<Row[]>(() => [blankRow(), blankRow(), blankRow()]);
  const [paste, setPaste] = useState("");
  const [badLines, setBadLines] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const pasteId = useId();
  const pastePlaceholder = suggestions.length
    ? suggestions
        .slice(0, 2)
        .map((x, n) => `${x.sku}, ${n ? 12 : 200}`)
        .join(String.fromCharCode(10))
    : "SKU, quantity";
  const add = useSessionApi<{ lines: { sku: string; quantity: number }[] }, Result>("POST", "/api/trade/quick-order");

  // Look every distinct SKU up in one request, a moment after typing stops
  const skus = useDeferredValue(
    [...new Set(rows.map((r) => r.sku.trim().toUpperCase()).filter((s) => s.length >= 3))].sort().join(","),
  );
  const lookup = useQuery({
    queryKey: ["trade", "lookup", skus],
    queryFn: ({ signal }) => apiGet<Lookup>(`/api/trade/lookup?skus=${encodeURIComponent(skus)}`, signal),
    enabled: skus.length > 0,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });
  const info = new Map((lookup.data?.items ?? []).map((i) => [i.sku.toUpperCase(), i]));

  const update = (key: number, change: Partial<Row>) => setRows((list) => list.map((r) => (r.key === key ? { ...r, ...change } : r)));
  const remove = (key: number) => setRows((list) => (list.length > 1 ? list.filter((r) => r.key !== key) : [blankRow()]));

  // A row is ready when its SKU is known, needs no options and meets the minimum
  const rowState = (r: Row): RowState => {
    const sku = r.sku.trim().toUpperCase();
    const qty = Number(r.quantity);
    if (!sku) return { kind: "empty" };
    const item = info.get(sku);
    if (!item) return { kind: sku.length >= 3 && lookup.isFetching ? "checking" : "unknown" };
    if (!item.found) return { kind: "missing" };
    if (item.needsOptions) return { kind: "options", item };
    if (!qty) return { kind: "noqty", item };
    if (qty < item.minOrder) return { kind: "below", item };
    return { kind: "ready", item, total: lineTotalFor(item.tiers, qty) };
  };
  const states = rows.map((r) => ({ row: r, state: rowState(r) }));
  const ready = states.filter((s) => s.state.kind === "ready");
  const estimate = ready.reduce((sum, s) => sum + (s.state.kind === "ready" ? s.state.total : 0), 0);

  function addPasted() {
    const { rows: parsed, bad } = parseList(paste);
    setBadLines(bad);
    if (!parsed.length) return;
    setRows((list) => [...list.filter((r) => r.sku.trim()), ...parsed].slice(0, 50));
    setPaste("");
  }

  function submit() {
    const lines = ready.map((s) => ({ sku: s.row.sku.trim().toUpperCase(), quantity: Number(s.row.quantity) }));
    if (!lines.length) return;
    add.mutate(
      { lines },
      {
        onSuccess: (res) => {
          setResult(res);
          const addedSkus = new Set(res.added.map((a) => a.sku.toUpperCase()));
          setRows((list) => {
            const left = list.filter((r) => !addedSkus.has(r.sku.trim().toUpperCase()));
            return left.length ? left : [blankRow(), blankRow(), blankRow()];
          });
          if (res.added.length) {
            toast.success(`${res.added.length} ${res.added.length === 1 ? "line" : "lines"} added to your basket`, {
              label: "View basket",
              href: "/basket",
            });
          }
        },
      },
    );
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        {result && (result.added.length > 0 || result.problems.length > 0) && (
          <div className="mb-6 grid gap-3">
            {result.added.length > 0 && (
              <FormAlert tone="success">
                Added {result.added.length} {result.added.length === 1 ? "line" : "lines"} to your basket.{" "}
                <Link href="/basket" className="font-semibold underline underline-offset-2">
                  Go to the basket
                </Link>
              </FormAlert>
            )}
            {result.problems.length > 0 && (
              <FormAlert>
                <span className="font-semibold">These lines weren&apos;t added:</span>
                <ul className="mt-1 space-y-0.5">
                  {result.problems.map((p) => (
                    <li key={p.sku}>
                      {p.sku}: {p.message}
                    </li>
                  ))}
                </ul>
              </FormAlert>
            )}
          </div>
        )}

        <div className="border border-[#e2e6ec]">
          <div className="hidden grid-cols-[180px_110px_minmax(0,1fr)_40px] gap-4 border-b border-[#e2e6ec] bg-[#fafbfc] px-4 py-3 text-xs font-medium text-muted md:grid">
            <span>SKU</span>
            <span>Quantity</span>
            <span>Product and trade price</span>
            <span className="sr-only">Remove</span>
          </div>
          <ul>
            {states.map(({ row, state }, i) => (
              <li
                key={row.key}
                className="grid grid-cols-[minmax(0,1fr)_96px_40px] items-start gap-x-3 gap-y-3 border-b border-[#eef1f5] px-4 py-3 last:border-b-0 md:grid-cols-[180px_110px_minmax(0,1fr)_40px] md:gap-4"
              >
                <label className="block">
                  <span className="sr-only">SKU, line {i + 1}</span>
                  <input
                    value={row.sku}
                    onChange={(e) => update(row.key, { sku: e.target.value.toUpperCase() })}
                    placeholder="SKU"
                    autoComplete="off"
                    spellCheck={false}
                    className={`h-10 w-full border bg-white px-3 font-mono text-[13px] uppercase transition-colors placeholder:font-sans placeholder:normal-case focus:border-navy focus:outline-none ${
                      state.kind === "missing" ? "border-red-400" : "border-line-strong"
                    }`}
                  />
                </label>
                <label className="block">
                  <span className="sr-only">Quantity, line {i + 1}</span>
                  <input
                    value={row.quantity}
                    onChange={(e) => update(row.key, { quantity: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                    inputMode="numeric"
                    placeholder="Qty"
                    className={`h-10 w-full border bg-white px-3 text-[13px] tabular-nums transition-colors focus:border-navy focus:outline-none ${
                      state.kind === "below" ? "border-amber-500" : "border-line-strong"
                    }`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => remove(row.key)}
                  aria-label={`Remove line ${i + 1}`}
                  className="grid size-10 place-items-center text-muted transition-colors hover:text-red-700 md:order-last"
                >
                  <Icon name="trash" size={18} />
                </button>
                <div aria-live="polite" className="col-span-3 min-h-10 md:col-span-1 md:flex md:items-center">
                  <RowInfo state={state} quantity={Number(row.quantity)} />
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e6ec] px-4 py-3">
            <button
              type="button"
              onClick={() => setRows((list) => (list.length < 50 ? [...list, blankRow()] : list))}
              className="inline-flex items-center gap-2 text-[13px] font-semibold text-navy hover:underline"
            >
              <Icon name="plus" size={16} />
              Add a line
            </button>
            <span className="text-xs text-muted">Up to 50 lines</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-navy/15 bg-[#f6f8fb] px-5 py-4">
          <p className="text-sm text-body">
            <span className="font-semibold text-navy tabular-nums">{ready.length}</span> {ready.length === 1 ? "line" : "lines"} ready
            {ready.length > 0 && (
              <>
                {" · "}
                <span className="font-semibold text-navy tabular-nums">{formatPrice(estimate)}</span> ex. VAT
              </>
            )}
          </p>
          <Button type="button" arrow loading={add.isPending} disabled={!ready.length} onClick={submit}>
            Add to basket
          </Button>
        </div>
        {add.isError && <p className="mt-3 text-[13px] text-red-700">{add.error.message}</p>}
      </div>

      <aside className="space-y-6">
        <section className="border border-[#e2e6ec] p-5">
          <h2 className="text-base/6 font-medium text-navy">Paste a list</h2>
          <p className="mt-1 text-[13px]/5 text-muted">One product per line: SKU, then quantity. Copy two columns straight from a spreadsheet.</p>
          <label htmlFor={pasteId} className="sr-only">
            SKUs and quantities
          </label>
          <textarea
            id={pasteId}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            rows={6}
            placeholder={pastePlaceholder}
            className="mt-3 block w-full resize-y border border-line-strong bg-white px-3 py-2.5 font-mono text-[13px] placeholder:text-muted/70 focus:border-navy focus:outline-none"
          />
          {badLines.length > 0 && (
            <p className="mt-2 text-[13px]/5 text-red-700">
              {badLines.length} {badLines.length === 1 ? "line" : "lines"} couldn&apos;t be read: {badLines.slice(0, 3).join("; ")}
            </p>
          )}
          <Button type="button" variant="outline" size="md" className="mt-3 w-full" onClick={addPasted} disabled={!paste.trim()}>
            Add to the list
          </Button>
        </section>

        {suggestions.length > 0 && (
          <section className="border border-[#e2e6ec] p-5">
            <h2 className="text-base/6 font-medium text-navy">Order by SKU</h2>
            <p className="mt-1 text-[13px]/5 text-muted">
              These need no options. Zips are configured on their product page: choose colour and length there.
            </p>
            <ul className="mt-3 space-y-1">
              {suggestions.slice(0, 8).map((s) => (
                <li key={s.sku}>
                  <button
                    type="button"
                    onClick={() =>
                      setRows((list) => {
                        const empty = list.find((r) => !r.sku.trim());
                        if (empty) return list.map((r) => (r.key === empty.key ? { ...r, sku: s.sku } : r));
                        return [...list, { key: nextKey++, sku: s.sku, quantity: "" }];
                      })
                    }
                    aria-label={`Add ${s.name}, SKU ${s.sku}, to the order`}
                    className="group flex w-full items-baseline justify-between gap-3 py-1 text-left"
                  >
                    <span className="truncate text-[13px] text-body group-hover:text-navy">{s.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted group-hover:text-navy">{s.sku}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}

function RowInfo({ state: s, quantity }: { state: RowState; quantity: number }) {
  if (s.kind === "empty") return <span className="text-[13px] text-muted/70">Enter a SKU</span>;
  if (s.kind === "checking" || s.kind === "unknown") return <span className="text-[13px] text-muted">Checking…</span>;
  if (s.kind === "missing") return <span className="text-[13px] text-red-700">We don&apos;t recognise this SKU</span>;
  if (!("item" in s)) return null;
  const { item } = s;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="relative size-10 shrink-0 overflow-hidden bg-[#f5f5f7]">
        <Image src={item.image.src} alt="" fill sizes="40px" className="object-cover" />
      </span>
      <span className="min-w-0">
        <Link href={`/products/${item.slug}`} className="block truncate text-[13px] font-medium text-ink hover:text-navy hover:underline">
          {item.name}
        </Link>
        <span className="block text-xs text-muted tabular-nums">
          {s.kind === "options" && <span className="text-amber-700">Choose colour and length on the product page</span>}
          {s.kind === "noqty" && <>From {formatPrice(item.price)} · minimum {quantityWithUnit(item.minOrder, item.unit)}</>}
          {s.kind === "below" && <span className="text-amber-700">Minimum {quantityWithUnit(item.minOrder, item.unit)}</span>}
          {s.kind === "ready" && (
            <>
              {quantityWithUnit(quantity, item.unit)} · <span className="font-semibold text-navy">{formatPrice(s.total)}</span>
            </>
          )}
        </span>
      </span>
    </div>
  );
}
