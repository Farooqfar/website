"use client";

import { useSyncExternalStore } from "react";

// A tiny toast store: call toast.success("Added to basket") from anywhere
// in the browser. <Toaster /> in the root layout shows them.

export type ToastTone = "success" | "error" | "info";
export type Toast = {
  id: number;
  tone: ToastTone;
  title: string;
  action?: { label: string; href: string };
};

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(tone: ToastTone, title: string, action?: Toast["action"]) {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, tone, title, action }];
  emit();
  window.setTimeout(() => dismiss(id), tone === "error" ? 6000 : 4000);
  return id;
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (title: string, action?: Toast["action"]) => push("success", title, action),
  error: (title: string, action?: Toast["action"]) => push("error", title, action),
  info: (title: string, action?: Toast["action"]) => push("info", title, action),
};

const empty: Toast[] = [];

export function useToasts() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
    () => empty,
  );
}
