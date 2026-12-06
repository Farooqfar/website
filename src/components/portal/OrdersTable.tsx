"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Icon from "@/components/ui/Icon";
import { OrderStatusBadge } from "@/components/portal/PortalUI";
import { formatDate, formatPrice } from "@/lib/format";
import type { OrderStatus } from "@/lib/store/types";

export type OrderRow = {
  id: string;
  createdAt: string;
  poNumber?: string;
  items: number;
  total: number;
  status: OrderStatus;
};

const tabs = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "done", label: "Delivered" },
  { key: "closed", label: "Cancelled and refunded" },
] as const;
type Tab = (typeof tabs)[number]["key"];

const OPEN: OrderStatus[] = ["awaiting_payment", "paid", "processing", "on_account", "shipped"];
const inTab = (tab: Tab, s: OrderStatus) =>
  tab === "all" ||
  (tab === "open" && OPEN.includes(s)) ||
  (tab === "done" && s === "delivered") ||
  (tab === "closed" && (s === "cancelled" || s === "refunded"));

// Orders with status tabs and a search on order or PO number. A table on
// wide screens, a list of rows on phones.
export default function OrdersTable({ orders, basePath, showPo = false }: { orders: OrderRow[]; basePath: string; showPo?: boolean }) {
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => Object.fromEntries(tabs.map((t) => [t.key, orders.filter((o) => inTab(t.key, o.status)).length])), [orders]);
  const needle = query.trim().toUpperCase();
  const rows = orders.filter(
    (o) => inTab(tab, o.status) && (!needle || o.id.includes(needle) || (o.poNumber ?? "").toUpperCase().includes(needle)),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Filter orders" className="flex flex-wrap gap-x-6 border-b border-[#e2e6ec]">
          {tabs.map((t) => {
            const on = tab === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => setTab(t.key)}
                className={`-mb-px border-b-2 pb-3 text-sm transition-colors ${
                  on ? "border-navy font-semibold text-navy" : "border-transparent text-muted hover:text-navy"
                }`}
              >
                {t.label} <span className="ml-0.5 text-xs font-normal text-muted tabular-nums">{counts[t.key]}</span>
              </button>
            );
          })}
        </div>
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Search orders</span>
          <Icon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={showPo ? "Order or PO number" : "Order number"}
            className="h-10 w-full border border-line-strong bg-white pr-3 pl-9 text-sm transition-colors placeholder:text-muted/80 focus:border-navy focus:outline-none"
          />
        </label>
      </div>

      {rows.length === 0 ? (
        <p className="py-14 text-center text-sm text-muted">No orders match.</p>
      ) : (
        <>
          <table className="mt-4 hidden w-full text-left text-sm md:table">
            <thead>
              <tr className="border-b border-[#e2e6ec] text-xs text-muted">
                <th scope="col" className="py-3 pr-4 font-medium">Order</th>
                <th scope="col" className="py-3 pr-4 font-medium">Date</th>
                {showPo && <th scope="col" className="py-3 pr-4 font-medium">PO number</th>}
                <th scope="col" className="py-3 pr-4 text-right font-medium">Items</th>
                <th scope="col" className="py-3 pr-4 text-right font-medium">Total</th>
                <th scope="col" className="py-3 pr-4 font-medium">Status</th>
                <th scope="col" className="py-3"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="group relative border-b border-[#eef1f5] transition-colors hover:bg-[#f8fafc]">
                  <td className="py-3.5 pr-4 font-semibold text-navy">
                    <Link href={`${basePath}/${o.id}`} className="after:absolute after:inset-0">
                      {o.id}
                    </Link>
                  </td>
                  <td className="py-3.5 pr-4 text-body tabular-nums">{formatDate(o.createdAt)}</td>
                  {showPo && <td className="py-3.5 pr-4 text-body">{o.poNumber ?? "—"}</td>}
                  <td className="py-3.5 pr-4 text-right text-body tabular-nums">{o.items}</td>
                  <td className="py-3.5 pr-4 text-right font-medium text-ink tabular-nums">{formatPrice(o.total)}</td>
                  <td className="py-3.5 pr-4">
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="py-3.5 text-right">
                    <Icon name="chevronRight" size={16} className="inline text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-navy" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="mt-2 md:hidden">
            {rows.map((o) => (
              <li key={o.id} className="border-b border-[#eef1f5]">
                <Link href={`${basePath}/${o.id}`} className="flex items-center justify-between gap-4 py-4">
                  <span>
                    <span className="block text-sm font-semibold text-navy">{o.id}</span>
                    <span className="mt-0.5 block text-xs text-muted tabular-nums">
                      {formatDate(o.createdAt)} · {o.items} {o.items === 1 ? "item" : "items"}
                    </span>
                    <span className="mt-1.5 block">
                      <OrderStatusBadge status={o.status} />
                    </span>
                  </span>
                  <span className="text-sm font-medium text-ink tabular-nums">{formatPrice(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
