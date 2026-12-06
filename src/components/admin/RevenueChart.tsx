"use client";

import { useId, useState } from "react";

type Month = { key: string; label: string; trade: number; retail: number };

const W = 640;
const H = 220;
const PAD = { top: 10, right: 12, bottom: 26, left: 44 };

// Net sales by month, trade (navy) and retail (grey), as in the overview
// design. Hover or arrow keys move the marker; the tooltip and a hidden
// table give the figures to everyone.
export default function RevenueChart({ months }: { months: Month[] }) {
  const [active, setActive] = useState(months.length - 1);
  const titleId = useId();
  const max = Math.max(1, ...months.flatMap((m) => [m.trade, m.retail]));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / Math.max(1, months.length - 1);
  const y = (v: number) => PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom);
  const path = (key: "trade" | "retail") => smooth(months.map((m, i) => [x(i), y(m[key])]));
  const area = `${path("trade")} L ${x(months.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`;
  const m = months[active];
  const money = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;
  const left = x(active) / W > 0.62;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-pan-y outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3d74c6]"
        role="img"
        aria-labelledby={titleId}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setActive((a) => Math.max(0, a - 1));
          if (e.key === "ArrowRight") setActive((a) => Math.min(months.length - 1, a + 1));
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * W;
          const i = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (months.length - 1));
          setActive(Math.min(months.length - 1, Math.max(0, i)));
        }}
      >
        <title id={titleId}>Net sales by month for the last twelve months, trade and retail. Use the arrow keys to read each month.</title>
        <defs>
          <linearGradient id="trade-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#0b2a5b" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0b2a5b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#eef1f5" />
            <text x={PAD.left - 8} y={y(t) + 3.5} textAnchor="end" className="fill-[#64748b] text-[10px] tabular-nums">
              {t >= 1000 ? `£${t / 1000}k` : `£${t}`}
            </text>
          </g>
        ))}
        {months.map((mo, i) => (
          <text key={mo.key} x={x(i)} y={H - 6} textAnchor="middle" className={`text-[10px] ${i === active ? "fill-[#0b2a5b] font-semibold" : "fill-[#64748b]"}`}>
            {mo.label}
          </text>
        ))}
        <path d={area} fill="url(#trade-fill)" />
        <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="#c9d2de" strokeDasharray="3 3" />
        <path d={path("retail")} fill="none" stroke="#9aa6b6" strokeWidth="1.75" className="chart-draw" pathLength={1} />
        <path d={path("trade")} fill="none" stroke="#0b2a5b" strokeWidth="2" className="chart-draw" pathLength={1} />
        <rect x={x(active) - 3.5} y={y(m.trade) - 3.5} width="7" height="7" fill="#0b2a5b" />
        <rect x={x(active) - 3.5} y={y(m.retail) - 3.5} width="7" height="7" fill="#9aa6b6" />
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[38%] border border-[#e2e6ec] bg-white px-3 py-2 text-[11px]/5 shadow-[0_8px_24px_-12px_rgb(11_42_91/0.35)] transition-[left] duration-150"
        style={left ? { right: `${100 - (x(active) / W) * 100 + 2}%` } : { left: `${(x(active) / W) * 100 + 2}%` }}
      >
        <p className="font-medium text-navy">{m.label}</p>
        <p className="flex items-center justify-between gap-5 text-body">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 bg-navy" />
            Trade
          </span>
          <span className="tabular-nums">{money(m.trade)}</span>
        </p>
        <p className="flex items-center justify-between gap-5 text-body">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 bg-[#9aa6b6]" />
            Retail
          </span>
          <span className="tabular-nums">{money(m.retail)}</span>
        </p>
      </div>
      <table className="sr-only">
        <caption>Net sales by month</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Trade</th>
            <th>Retail</th>
          </tr>
        </thead>
        <tbody>
          {months.map((mo) => (
            <tr key={mo.key}>
              <td>{mo.label}</td>
              <td>{money(mo.trade)}</td>
              <td>{money(mo.retail)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

// A gentle curve through the points (monotone enough for monthly sales)
function smooth(points: number[][]) {
  if (points.length < 2) return "";
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}
