import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  defaultShouldDehydrateQuery,
  QueryClient,
  type DehydratedState,
  type QueryKey,
} from "@tanstack/react-query";

// Builds TanStack Query hydration state that can be prerendered.
// TanStack's own dehydrate() reads Date.now(), which Cache Components
// doesn't allow while prerendering, so the timestamp is cached with the same
// tags as the data and the state is assembled by hand.
// Pattern from node_modules/next/dist/docs/app/guides/client-side-data-fetching/tanstack-query.md

type HydratedQuery = { queryKey: QueryKey; data: unknown };

async function getHydrationUpdatedAt(tags: string[]) {
  "use cache";
  cacheTag(...tags);
  cacheLife("hours");
  return Date.now();
}

export async function dehydrate(queries: HydratedQuery[], { tags }: { tags: string[] }): Promise<DehydratedState> {
  const updatedAt = await getHydrationUpdatedAt(tags);
  const queryClient = new QueryClient();
  for (const query of queries) {
    queryClient.setQueryData(query.queryKey, query.data, { updatedAt });
  }
  return {
    mutations: [],
    queries: queryClient
      .getQueryCache()
      .getAll()
      .filter((query) => defaultShouldDehydrateQuery(query))
      .map((query) => ({
        dehydratedAt: updatedAt,
        queryHash: query.queryHash,
        queryKey: query.queryKey,
        state: query.state,
        ...(query.meta ? { meta: query.meta } : {}),
      })),
  };
}
