"use client";

import { useId, useState } from "react";

type Item = { question: string; answer: string };

// Questions that open one at a time. The answer's height animates with a
// grid-rows transition, so no measuring is needed.
export default function FaqList({ items, className = "", openFirst = true }: { items: Item[]; className?: string; openFirst?: boolean }) {
  const [open, setOpen] = useState<number | null>(openFirst ? 0 : null);
  const base = useId();
  return (
    <ul className={`border-t border-[#e2e6ec] ${className}`}>
      {items.map((item, i) => {
        const isOpen = open === i;
        const id = `${base}-${i}`;
        return (
          <li key={item.question} className="border-b border-[#e2e6ec]">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-center justify-between gap-6 py-5 text-left text-base/6 font-medium text-navy"
              >
                {item.question}
                <span aria-hidden="true" className="relative size-4 shrink-0">
                  <span className="absolute top-1/2 left-0 h-[1.5px] w-4 -translate-y-1/2 bg-current" />
                  <span
                    className={`absolute top-0 left-1/2 h-4 w-[1.5px] -translate-x-1/2 bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "scale-y-0 rotate-90" : ""
                    }`}
                  />
                </span>
              </button>
            </h3>
            <div
              id={id}
              className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              }`}
            >
              <div className="overflow-hidden" inert={!isOpen}>
                <p className="max-w-[720px] pb-6 text-[15px]/7 font-light whitespace-pre-line text-body">{item.answer}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
