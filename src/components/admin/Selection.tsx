"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import Icon from "@/components/ui/Icon";

// Tick boxes for server-rendered tables: the page renders the rows, these
// small client parts keep the ticked ids and show a bar to export them.
type Selection = { ids: string[]; picked: string[]; toggle: (id: string) => void; setPicked: (ids: string[]) => void };
const SelectionContext = createContext<Selection | null>(null);
const useSelection = () => {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("Selection parts need a SelectionProvider");
  return ctx;
};

export function SelectionProvider({ ids, children }: { ids: string[]; children: ReactNode }) {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return <SelectionContext.Provider value={{ ids, picked, toggle, setPicked }}>{children}</SelectionContext.Provider>;
}

export function SelectAllBox({ label }: { label: string }) {
  const { ids, picked, setPicked } = useSelection();
  const all = ids.length > 0 && picked.length === ids.length;
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="admin-check"
      checked={all}
      ref={(el) => {
        if (el) el.indeterminate = picked.length > 0 && !all;
      }}
      onChange={() => setPicked(all ? [] : ids)}
    />
  );
}

export function SelectBox({ id, label }: { id: string; label: string }) {
  const { picked, toggle } = useSelection();
  return <input type="checkbox" aria-label={label} className="admin-check" checked={picked.includes(id)} onChange={() => toggle(id)} />;
}

export function SelectionBar({ noun, exportHref }: { noun: string; exportHref: string }) {
  const { picked, setPicked } = useSelection();
  if (!picked.length) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#e2e6ec] bg-[#f6f8fb] px-5 py-2.5 text-[13px]" role="status">
      <span className="text-navy">
        {picked.length} {noun}
        {picked.length === 1 ? "" : "s"} selected
      </span>
      <div className="flex gap-2">
        <button type="button" onClick={() => setPicked([])} className="px-2 text-xs text-muted hover:text-navy">
          Clear
        </button>
        <a href={`${exportHref}${exportHref.includes("?") ? "&" : "?"}ids=${picked.join(",")}`} className={buttonStyles.small}>
          <Icon name="download" size={14} />
          Export selected
        </a>
      </div>
    </div>
  );
}
