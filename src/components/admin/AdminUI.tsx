import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";
import type { CustomerStatus, OrderStatus, QuoteStatus } from "@/lib/store/types";

// Building blocks of the admin dashboard, from the approved admin design:
// white and minimal, Montserrat, square corners, hairline borders, Solar
// line icons, small square status dots. Server-safe (no hooks), so pages can
// render them directly.

// ------------------------------------------------------------------ buttons

const buttonBase =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 px-4 text-[13px]/5 font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-50";

export const buttonStyles = {
  primary: `${buttonBase} bg-navy text-white hover:bg-navy-hover hover:shadow-[0_6px_16px_-8px_rgb(11_42_91/0.6)]`,
  secondary: `${buttonBase} border border-[#d5dbe3] bg-white text-navy hover:border-navy`,
  danger: `${buttonBase} border border-red-300 bg-white text-red-700 hover:border-red-600 hover:bg-red-50`,
  small: "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 border border-[#d5dbe3] bg-white px-3 text-xs/4 font-medium text-navy transition-colors duration-200 hover:border-navy disabled:pointer-events-none disabled:opacity-50",
};

type AdminLinkButtonProps = {
  href: string;
  icon?: IconName;
  variant?: keyof typeof buttonStyles;
  children: ReactNode;
  className?: string;
  external?: boolean;
} & Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "className" | "children">;

export function AdminLinkButton({ href, icon, variant = "secondary", children, className = "", external, ...props }: AdminLinkButtonProps) {
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </>
  );
  if (external || href.startsWith("/api/")) {
    return (
      <a href={href} className={`${buttonStyles[variant]} ${className}`} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={`${buttonStyles[variant]} ${className}`} {...props}>
      {content}
    </Link>
  );
}

// Underlined text link with the small arrow from the design ("Open sales report ↗")
export function ArrowLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  const classes = `group inline-flex items-center gap-1 text-xs/4 font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] transition-colors hover:decoration-navy ${className}`;
  const arrow = <Icon name="arrowUp" size={12} className="rotate-45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />;
  return href.startsWith("/api/") || href.startsWith("http") ? (
    <a href={href} className={classes}>
      {children}
      {arrow}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {children}
      {arrow}
    </Link>
  );
}

// -------------------------------------------------------------- page parts

export function PageHeader({
  title,
  text,
  actions,
  breadcrumb,
  badge,
}: {
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: { label: string; href: string };
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {breadcrumb && (
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-xs/4 text-muted">
            <Link href={breadcrumb.href} className="hover:text-navy hover:underline">
              {breadcrumb.label}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink" aria-current="page">
              {title}
            </span>
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px]/[1.15] font-light text-navy">{title}</h1>
          {badge}
        </div>
        {text && <p className="mt-2 text-[13px]/5 text-muted">{text}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  text,
  action,
  children,
  className = "",
  flush,
  id,
}: {
  title?: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  // Tables run edge to edge inside the card's padding line
  flush?: boolean;
  id?: string;
}) {
  return (
    <section id={id} aria-label={typeof title === "string" ? title : undefined} className={`border border-[#e2e6ec] bg-white ${className}`}>
      {(title || action) && (
        <div className={`flex flex-wrap items-start justify-between gap-x-4 gap-y-3 ${flush ? "px-5 pt-5 pb-4" : "px-5 pt-5"}`}>
          <div className="min-w-0">
            {title && <h2 className="text-[15px]/6 font-medium text-navy">{title}</h2>}
            {text && <p className="mt-0.5 text-xs/5 text-muted">{text}</p>}
          </div>
          {action && <div className="max-w-full shrink-0">{action}</div>}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

// Four numbers in a row joined by hairlines (Overview, Quotations, Reports)
export function StatStrip({ children }: { children: ReactNode }) {
  return <div className="grid gap-px border border-[#e2e6ec] bg-[#e2e6ec] sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function Stat({ label, value, note, tone = "muted" }: { label: string; value: ReactNode; note?: ReactNode; tone?: "muted" | "up" | "down" | "warn" }) {
  const toneClass = { muted: "text-muted", up: "text-[#1f7a4d]", down: "text-red-700", warn: "text-[#b54708]" }[tone];
  return (
    <div className="bg-white px-5 py-4.5">
      <p className="text-xs/5 text-muted">{label}</p>
      <p className="mt-1.5 text-[30px]/[1.15] font-light text-navy tabular-nums">{value}</p>
      {note && <p className={`mt-2 flex items-center gap-1.5 text-xs/4 ${toneClass}`}>{note}</p>}
    </div>
  );
}

// "↗ 12.4% vs previous 30 days"
export function Trend({ value, suffix }: { value: number | null; suffix: string }) {
  if (value === null) return <span className="text-muted">No earlier data</span>;
  const up = value >= 0;
  return (
    <>
      <Icon name="arrowUp" size={12} className={up ? "rotate-45 text-[#1f7a4d]" : "rotate-[135deg] text-red-700"} />
      <span className={up ? "text-[#1f7a4d]" : "text-red-700"}>{Math.abs(value).toLocaleString("en-GB")}%</span>
      <span className="text-muted">{suffix}</span>
    </>
  );
}

// ------------------------------------------------------------ status dots

export type Tone = "navy" | "green" | "orange" | "red" | "grey" | "blue";
const dot: Record<Tone, string> = {
  navy: "bg-navy",
  blue: "bg-[#3d74c6]",
  green: "bg-[#1f7a4d]",
  orange: "bg-[#c2410c]",
  red: "bg-[#b42318]",
  grey: "bg-[#9aa6b6]",
};

export function StatusDot({ tone, children, className = "" }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xs/4 whitespace-nowrap text-body ${className}`}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 ${dot[tone]}`} />
      {children}
    </span>
  );
}

export const orderTone: Record<OrderStatus, Tone> = {
  awaiting_payment: "orange",
  paid: "green",
  processing: "blue",
  on_account: "navy",
  shipped: "navy",
  delivered: "green",
  cancelled: "grey",
  refunded: "red",
};

export const quoteTone: Record<QuoteStatus, Tone> = {
  new: "blue",
  in_review: "orange",
  sent: "navy",
  accepted: "green",
  declined: "grey",
};

export const customerTone: Record<CustomerStatus, Tone> = {
  active: "green",
  pending: "orange",
  rejected: "grey",
  suspended: "red",
};

export const customerStatusLabels: Record<CustomerStatus, string> = {
  active: "Active",
  pending: "Awaiting approval",
  rejected: "Rejected",
  suspended: "Suspended",
};

// ------------------------------------------------------------------ tables

export const table = {
  wrap: "relative overflow-x-auto",
  table: "w-full min-w-[720px] border-collapse text-left text-[13px]/5",
  th: "h-10 border-b border-[#e2e6ec] px-3 text-xs/4 font-normal whitespace-nowrap text-muted first:pl-5 last:pr-5",
  td: "border-b border-[#eef1f5] px-3 py-3 align-middle first:pl-5 last:pr-5",
  row: "transition-colors duration-150 hover:bg-[#fafbfc]",
  num: "text-right tabular-nums",
};

export function TableFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs/4 text-muted">{children}</div>;
}

// Tabs that are links (?status=…), with counts
export function TabLinks({ tabs, label }: { tabs: { label: string; count?: number; href: string; active: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto border-b border-[#e2e6ec] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ul className="flex min-w-max gap-1 px-1">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              scroll={false}
              aria-current={t.active ? "page" : undefined}
              className={`relative flex h-10 items-center gap-1.5 px-2 text-[13px]/5 transition-colors ${
                t.active ? "font-medium text-navy after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:bg-navy" : "text-body hover:text-navy"
              }`}
            >
              {t.label}
              {t.count !== undefined && <span className="text-[11px]/4 text-muted tabular-nums">{t.count.toLocaleString("en-GB")}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Pagination({
  page,
  pageCount,
  total,
  noun,
  pageSize,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  total: number;
  noun: string;
  pageSize: number;
  hrefFor: (page: number) => string;
}) {
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <TableFooter>
      <p className="tabular-nums">
        Showing {from} to {to} of {total.toLocaleString("en-GB")} {noun}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} scroll={false} className={buttonStyles.small}>
            <Icon name="arrowLeft" size={14} />
            Previous
          </Link>
        ) : (
          <span aria-disabled="true" className={`${buttonStyles.small} opacity-40`}>
            <Icon name="arrowLeft" size={14} />
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link href={hrefFor(page + 1)} scroll={false} className={buttonStyles.small}>
            Next
          </Link>
        ) : (
          <span aria-disabled="true" className={`${buttonStyles.small} opacity-40`}>
            Next
          </span>
        )}
      </div>
    </TableFooter>
  );
}

// Label and value rows in side panels ("Contact  Ellen Marsh")
export function Facts({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="space-y-2.5 text-[13px]/5">
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">{r.label}</dt>
          <dd className="text-right text-ink tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ icon = "inbox", title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <Icon name={icon} size={28} className="mx-auto text-navy" />
      <p className="mt-3 text-sm/6 font-medium text-navy">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-[13px]/5 text-muted">{text}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function NoAccess({ area }: { area: string }) {
  return (
    <div className="mt-10 border border-[#e2e6ec]">
      <Empty icon="lock" title={`Your role can't open ${area}`} text="Ask a super admin if you need access. Every role is listed under Staff and roles." action={<AdminLinkButton href="/admin">Back to overview</AdminLinkButton>} />
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="h-8 w-56 bg-[#eef1f5]" />
      <div className="mt-3 h-4 w-80 bg-[#f2f4f7]" />
      <div className="mt-8 h-24 bg-[#f6f7f9]" />
      <div className="mt-6 h-96 bg-[#f6f7f9]" />
    </div>
  );
}

// Small square thumbnail of a product photo
export function Thumb({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    <span className="relative block size-9 shrink-0 overflow-hidden bg-[#f5f5f7]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full object-cover" />
    </span>
  );
}

export const money = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const moneyShort = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;

const dayTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "Europe/London" });
export const fmtDayTime = (iso: string) => dayTime.format(new Date(iso));
export const fmtDay = (iso: string) => dayMonth.format(new Date(iso));
export const fmtMonthYear = (iso: string) => monthYear.format(new Date(iso));

export function ago(iso: string | undefined, now = Date.now()) {
  if (!iso) return "Not signed in yet";
  const minutes = Math.round((now - new Date(iso).getTime()) / 60000);
  if (minutes < 5) return "Now";
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return fmtDay(iso);
}
