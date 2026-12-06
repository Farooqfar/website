"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError, apiSend } from "@/lib/api/client";
import type { ProductSummary } from "@/lib/catalog/types";
import { queryKeys } from "@/lib/query/keys";
import { sessionQuery } from "@/lib/query/options";
import type { QuoteInput, ReviewInput, Selection, SessionState, VatMode, DeliveryRegion } from "@/lib/session/types";
import { useHydrated } from "@/hooks/useHydrated";

// The shopper's session through TanStack Query: one cached copy of
// basket, saved list, compare list and preferences. Every write returns the
// new session and replaces the cache entry; the quick ones (save, compare,
// preferences) update the screen first and roll back if the server says no.

export function useSession() {
  const hydrated = useHydrated();
  // Starts after hydration: the session is per browser, so it's never part
  // of the prerendered page
  return useQuery({ ...sessionQuery(), enabled: hydrated });
}

const sessionKey = queryKeys.session();

function useSessionMutation<V>(
  send: (vars: V, csrfToken: string) => Promise<SessionState>,
  optimistic?: (state: SessionState, vars: V) => SessionState,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => {
      const attempt = async (fresh: boolean) => {
        const session = fresh
          ? await queryClient.fetchQuery({ ...sessionQuery(), staleTime: 0 })
          : await queryClient.ensureQueryData(sessionQuery());
        return send(vars, session.csrfToken);
      };
      try {
        return await attempt(false);
      } catch (error) {
        // Expired session (or a server restart): get a new one and retry once
        if (error instanceof ApiRequestError && (error.code === "no_session" || error.code === "bad_csrf")) {
          return attempt(true);
        }
        throw error;
      }
    },
    onMutate: async (vars) => {
      if (!optimistic) return { previous: undefined };
      await queryClient.cancelQueries({ queryKey: sessionKey });
      const previous = queryClient.getQueryData<SessionState>(sessionKey);
      if (previous) queryClient.setQueryData(sessionKey, optimistic(previous, vars));
      return { previous };
    },
    onError: (_error, _vars, result) => {
      if (result?.previous) queryClient.setQueryData(sessionKey, result.previous);
    },
    onSuccess: (state) => {
      queryClient.setQueryData(sessionKey, state);
    },
  });
}

export type AddToBasketInput = { slug: string; quantity: number; selection: Selection };

export function useAddToBasket() {
  return useSessionMutation((vars: AddToBasketInput, token) =>
    apiSend<SessionState>("POST", "/api/basket", vars, token),
  );
}

export function useUpdateBasketLine() {
  return useSessionMutation(
    (vars: { lineId: string; quantity: number }, token) => apiSend<SessionState>("PATCH", "/api/basket", vars, token),
  );
}

export function useRemoveBasketLine() {
  return useSessionMutation(
    (vars: { lineId: string }, token) => apiSend<SessionState>("DELETE", "/api/basket", vars, token),
    (state, { lineId }) => {
      const lines = state.basket.lines.filter((l) => l.id !== lineId);
      return { ...state, basket: { ...state.basket, lines, count: lines.length } };
    },
  );
}

export function useToggleSaved() {
  return useSessionMutation(
    (vars: { slug: string }, token) => apiSend<SessionState>("POST", "/api/saved", vars, token),
    (state, { slug }) => ({
      ...state,
      saved: state.saved.includes(slug) ? state.saved.filter((s) => s !== slug) : [...state.saved, slug],
    }),
  );
}

export type CompareChange =
  | { action: "add"; slug: string; product?: ProductSummary }
  | { action: "remove"; slug: string }
  | { action: "clear" };

export function useCompare() {
  return useSessionMutation(
    (change: CompareChange, token) => {
      const body = change.action === "clear" ? change : { action: change.action, slug: change.slug };
      return apiSend<SessionState>("POST", "/api/compare", body, token);
    },
    (state, change) => {
      if (change.action === "clear") return { ...state, compare: [] };
      if (change.action === "remove") return { ...state, compare: state.compare.filter((p) => p.slug !== change.slug) };
      if (!change.product || state.compare.some((p) => p.slug === change.slug)) return state;
      return { ...state, compare: [...state.compare, change.product] };
    },
  );
}

export function usePreferences() {
  return useSessionMutation(
    (vars: { vat?: VatMode; region?: DeliveryRegion }, token) =>
      apiSend<SessionState>("PATCH", "/api/session", vars, token),
    (state, vars) => ({ ...state, preferences: { ...state.preferences, ...vars } }),
  );
}

// Writes that don't change the session but still need its CSRF token
export function useTokenMutation<V, R>(send: (vars: V, csrfToken: string) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => {
      const session = await queryClient.ensureQueryData(sessionQuery());
      try {
        return await send(vars, session.csrfToken);
      } catch (error) {
        if (error instanceof ApiRequestError && (error.code === "no_session" || error.code === "bad_csrf")) {
          const fresh = await queryClient.fetchQuery({ ...sessionQuery(), staleTime: 0 });
          return send(vars, fresh.csrfToken);
        }
        throw error;
      }
    },
  });
}

export function useRequestQuote() {
  return useTokenMutation((vars: QuoteInput, token) =>
    apiSend<{ reference: string }>("POST", "/api/quotes", vars, token),
  );
}

export function useSubmitReview(slug: string) {
  return useTokenMutation((vars: ReviewInput, token) =>
    apiSend<{ ok: true; message?: string }>("POST", `/api/products/${encodeURIComponent(slug)}/reviews`, vars, token),
  );
}

// A JSON write to any of the site's API routes, with the session's CSRF
// token (retried once with a fresh session if it had expired)
export function useApiMutation<V, R = unknown>(method: "POST" | "PATCH" | "DELETE", path: string) {
  return useTokenMutation((vars: V, token) => apiSend<R>(method, path, vars, token));
}

// ------------------------------------------------------------- accounts

export type AuthResult = SessionState & { redirect?: string; devLink?: string };

// Sign in, register and sign out. Each answer carries the new session (its
// id and CSRF token change on every sign-in and sign-out), which replaces
// the cached one so the header and prices follow at once.
export function useAuth<V>(path: "/api/auth/login" | "/api/auth/register" | "/api/auth/logout") {
  const queryClient = useQueryClient();
  const send = useTokenMutation((vars: V, token) => apiSend<AuthResult>("POST", path, vars, token));
  return {
    ...send,
    mutate: (vars: V, options?: { onSuccess?: (result: AuthResult) => void }) =>
      send.mutate(vars, {
        onSuccess: (result) => {
          const { redirect: _redirect, devLink: _devLink, ...state } = result;
          void _redirect;
          void _devLink;
          queryClient.setQueryData(sessionKey, state);
          options?.onSuccess?.(result);
        },
      }),
  };
}

// A write whose answer includes the new session (reorder, quick order):
// the basket in the header updates straight away
export function useSessionApi<V, R extends SessionState>(method: "POST" | "PATCH" | "DELETE", path: string) {
  const queryClient = useQueryClient();
  const send = useTokenMutation((vars: V, token) => apiSend<R>(method, path, vars, token));
  return {
    ...send,
    mutate: (vars: V, options?: { onSuccess?: (result: R) => void }) =>
      send.mutate(vars, {
        onSuccess: (result) => {
          queryClient.setQueryData(sessionKey, {
            csrfToken: result.csrfToken,
            account: result.account,
            basket: result.basket,
            saved: result.saved,
            compare: result.compare,
            preferences: result.preferences,
          } satisfies SessionState);
          options?.onSuccess?.(result);
        },
      }),
  };
}
