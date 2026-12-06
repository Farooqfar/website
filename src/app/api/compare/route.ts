import type { NextRequest } from "next/server";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { changeCompare, toSessionState } from "@/lib/server/shop";
import { compareSchema } from "@/lib/session/types";

// POST /api/compare { action: "add"|"remove", slug } | { action: "clear" }
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "compare");
    await changeCompare(session, await readJson(req, compareSchema));
    return json(await toSessionState(session));
  });
}
