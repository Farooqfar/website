"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// false during server rendering and the first client render, true after
// hydration. Lets browser-only data (the session) start after the page is
// interactive without a hydration mismatch.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
