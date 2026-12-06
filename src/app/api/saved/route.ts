import type { NextRequest } from "next/server";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { toSessionState, toggleSaved } from "@/lib/server/shop";
import { savedSchema } from "@/lib/session/types";

// POST /api/saved { slug }: adds the product to the saved list, or removes it
// if it's already there
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "saved");
    const { slug } = await readJson(req, savedSchema);
    await toggleSaved(session, slug);
    return json(await toSessionState(session));
  });
}
