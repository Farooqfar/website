"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError, apiSend } from "@/lib/api/client";
import type { CheckoutQuote } from "@/lib/checkout/types";
import { queryKeys } from "@/lib/query/keys";
import { sessionQuery } from "@/lib/query/options";

export type TotalsInput = { country: string; rateId?: string; coupon?: string; email?: string };

// The order priced by the server for the chosen country, delivery rate and
// discount code. A POST (the code stays out of URLs) used as a query: it
// refetches when any input changes and keeps the last totals on screen
// while the next ones load, so the summary never flashes empty.
export function useCheckoutTotals(input: TotalsInput, enabled = true) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.checkoutTotals(input),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const send = (token: string) => apiSend<CheckoutQuote>("POST", "/api/checkout/totals", input, token);
      const session = await queryClient.ensureQueryData(sessionQuery());
      try {
        return await send(session.csrfToken);
      } catch (error) {
        if (error instanceof ApiRequestError && (error.code === "no_session" || error.code === "bad_csrf")) {
          const fresh = await queryClient.fetchQuery({ ...sessionQuery(), staleTime: 0 });
          return send(fresh.csrfToken);
        }
        throw error;
      }
    },
  });
}
