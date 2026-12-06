import "server-only";

// A small client for Upstash Redis over its REST API (plain fetch, no
// package). Vercel's Upstash integration sets KV_REST_API_URL and
// KV_REST_API_TOKEN. Without them, as in local development, the shop keeps
// its data in .data and its sessions in memory.
//
// Why it's needed: Vercel runs the site on many short-lived servers, so
// anything kept in one server's memory or temp folder (baskets, sign-ins,
// orders, admin changes) is lost when the next request lands elsewhere.

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const redisEnabled = Boolean(url && token);

export async function redis<T = unknown>(...command: (string | number)[]): Promise<T> {
  if (!url || !token) throw new Error("[redis] KV_REST_API_URL and KV_REST_API_TOKEN aren't set");
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command.map(String)),
  });
  const body = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
  if (!res.ok || body.error) throw new Error(`[redis] ${command[0]} failed: ${body.error ?? res.status}`);
  return body.result as T;
}
