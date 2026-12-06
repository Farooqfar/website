"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusDot, buttonStyles, money, orderTone, table, type Tone } from "@/components/admin/AdminUI";
import Icon from "@/components/ui/Icon";
import type { OrderStatus } from "@/lib/store/types";

export type OrderRow = {
  id: string;
  date: string;
  customer: string;
  email: string;
  type: "retail" | "trade";
  items: number;
  payment: string;
  total: number;
  status: OrderStatus;
  statusLabel: string;
  invoice: boolean;
};

const box = "admin-check";

// The orders list from the admin design. Ticking orders shows a bar to
// download just those as CSV.
export default function OrdersTable({ rows }: { rows: OrderRow[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const all = rows.length > 0 && picked.length === rows.length;
  const some = picked.length > 0 && !all;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      {picked.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#e2e6ec] bg-[#f6f8fb] px-5 py-2.5 text-[13px]" role="status">
          <span className="text-navy">
            {picked.length} order{picked.length === 1 ? "" : "s"} selected
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPicked([])} className="px-2 text-xs text-muted hover:text-navy">
              Clear
            </button>
            <a href={`/api/admin/export/orders?ids=${picked.join(",")}`} className={buttonStyles.small}>
              <Icon name="download" size={14} />
              Export selected
            </a>
          </div>
        </div>
      )}
      <div className={table.wrap}>
        <table className={`${table.table} min-w-[960px]`}>
          <thead>
            <tr>
              <th className={`${table.th} w-10`}>
                <input
                  type="checkbox"
                  aria-label="Select all orders on this page"
                  className={box}
                  checked={all}
                  ref={(el) => {
                    if (el) el.indeterminate = some;
                  }}
                  onChange={() => setPicked(all ? [] : rows.map((r) => r.id))}
                />
              </th>
              <th className={table.th}>Order</th>
              <th className={table.th}>Date</th>
              <th className={table.th}>Customer</th>
              <th className={table.th}>Type</th>
              <th className={`${table.th} text-right`}>Items</th>
              <th className={table.th}>Payment</th>
              <th className={`${table.th} text-right`}>Total</th>
              <th className={table.th}>Status</th>
              <th className={`${table.th} text-right`}>Invoice</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className={`${table.row} ${picked.includes(o.id) ? "bg-[#f6f8fb]" : ""}`}>
                <td className={table.td}>
                  <input type="checkbox" aria-label={`Select ${o.id}`} className={box} checked={picked.includes(o.id)} onChange={() => toggle(o.id)} />
                </td>
                <td className={table.td}>
                  <Link href={`/admin/orders/${o.id}`} className="font-medium whitespace-nowrap text-navy hover:underline">
                    {o.id}
                  </Link>
                </td>
                <td className={`${table.td} whitespace-nowrap text-muted tabular-nums`}>{o.date}</td>
                <td className={table.td}>
                  <span className="block font-medium text-ink">{o.customer}</span>
                  <span className="block text-xs text-muted">{o.email}</span>
                </td>
                <td className={`${table.td} text-body capitalize`}>{o.type}</td>
                <td className={`${table.td} ${table.num} text-body`}>{o.items}</td>
                <td className={`${table.td} whitespace-nowrap text-body`}>{o.payment}</td>
                <td className={`${table.td} ${table.num} font-medium text-ink`}>{money(o.total)}</td>
                <td className={table.td}>
                  <StatusDot tone={orderTone[o.status] as Tone}>{o.statusLabel}</StatusDot>
                </td>
                <td className={`${table.td} text-right`}>
                  {o.invoice && (
                    <a href={`/invoices/${o.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-navy hover:underline">
                      <Icon name="download" size={14} />
                      PDF
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
