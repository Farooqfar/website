import type { NextRequest } from "next/server";
import { getOrCreateSession } from "@/lib/server/session";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { toSessionState } from "@/lib/server/shop";
import { preferencesSchema } from "@/lib/session/types";

// GET /api/session: starts a session if there isn't one (sets the signed
// cookie) and returns the basket, lists, preferences and the CSRF token.
export async function GET() {
  return handle(async () => json(await toSessionState(await getOrCreateSession())));
}

// PATCH /api/session { vat?: "ex"|"inc", region?: "uk"|"eu"|"world" }
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "session");
    const changes = await readJson(req, preferencesSchema);
    session.preferences = { ...session.preferences, ...changes };
    return json(await toSessionState(session));
  });
}
