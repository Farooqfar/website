"use client";

import Link from "next/link";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useSessionApi } from "@/hooks/useShop";
import type { SessionState } from "@/lib/session/types";
import { toast } from "@/lib/ui/toast";

type ReorderResult = SessionState & { added: string[]; skipped: { name: string; slug: string; reason: string }[] };

// "Reorder" puts the order's lines back in the basket at today's prices.
// Lines that need their options chosen again are listed with a link.
export function ReorderButton({ orderId, size = "md" }: { orderId: string; size?: "md" | "sm" }) {
  const reorder = useSessionApi<{ orderId: string }, ReorderResult>("POST", "/api/account/reorder");
  const [skipped, setSkipped] = useState<ReorderResult["skipped"]>([]);

  return (
    <div className="contents">
      <Button
        type="button"
        size={size}
        loading={reorder.isPending}
        onClick={() =>
          reorder.mutate(
            { orderId },
            {
              onSuccess: (result) => {
                setSkipped(result.skipped);
                if (result.added.length) {
                  toast.success(
                    `${result.added.length} ${result.added.length === 1 ? "line" : "lines"} added to your basket`,
                    { label: "View basket", href: "/basket" },
                  );
                } else {
                  toast.info("Nothing could be added automatically. See the note below.");
                }
              },
            },
          )
        }
      >
        <Icon name="reorder" size={18} />
        Reorder
      </Button>
      {reorder.isError && <p className="order-last basis-full text-[13px] text-red-700">{reorder.error.message}</p>}
      {skipped.length > 0 && (
        <div role="status" className="order-last max-w-md basis-full animate-[search-pop_0.35s_ease-out] border border-[#cfd9e8] bg-[#f6f8fb] px-4 py-3 text-[13px]/5 text-navy">
          <p className="font-semibold">Add these by hand:</p>
          <ul className="mt-1 space-y-0.5">
            {skipped.map((s) => (
              <li key={s.slug}>
                <Link href={`/products/${s.slug}`} className="underline underline-offset-2">
                  {s.name}
                </Link>{" "}
                <span className="text-muted">({s.reason})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <Button type="button" variant="outline" size="md" onClick={() => window.print()}>
      <Icon name="printer" size={18} />
      {label}
    </Button>
  );
}
