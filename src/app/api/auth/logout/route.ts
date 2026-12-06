import type { NextRequest } from "next/server";
import { signOut } from "@/lib/server/accounts";
import { guardWrite, handle, json } from "@/lib/server/security";
import { toSessionState } from "@/lib/server/shop";

// POST /api/auth/logout: signs out and starts a new session id. The basket
// stays, so a shopper who signs out mid-order keeps what they picked.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "logout");
    return json(await toSessionState(await signOut(session)));
  });
}
