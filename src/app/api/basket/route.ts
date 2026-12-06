import type { NextRequest } from "next/server";
import { guardWrite, handle, json, readJson } from "@/lib/server/security";
import { addToBasket, removeBasketLine, toSessionState, updateBasketLine } from "@/lib/server/shop";
import { basketAddSchema, basketRemoveSchema, basketUpdateSchema } from "@/lib/session/types";

// POST /api/basket { slug, quantity, selection }: add a line (or top up the
// matching one)
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "basket");
    const input = await readJson(req, basketAddSchema);
    await addToBasket(session, input.slug, input.quantity, input.selection);
    return json(await toSessionState(session), { status: 201 });
  });
}

// PATCH /api/basket { lineId, quantity }: change a quantity (0 removes it)
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "basket");
    const input = await readJson(req, basketUpdateSchema);
    await updateBasketLine(session, input.lineId, input.quantity);
    return json(await toSessionState(session));
  });
}

// DELETE /api/basket { lineId }
export async function DELETE(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "basket");
    const input = await readJson(req, basketRemoveSchema);
    removeBasketLine(session, input.lineId);
    return json(await toSessionState(session));
  });
}
