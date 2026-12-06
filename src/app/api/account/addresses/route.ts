import type { NextRequest } from "next/server";
import { z } from "zod";
import { addressSchema } from "@/lib/forms/schemas";
import { customerFor } from "@/lib/server/auth";
import { ApiError, guardWrite, handle, json, readJson } from "@/lib/server/security";
import { mutateStore } from "@/lib/server/store";
import type { Address } from "@/lib/store/types";

const MAX_ADDRESSES = 10;

async function save(customerId: string | undefined, change: (list: Address[]) => Address[]) {
  const customer = await customerFor(customerId);
  return mutateStore((data) => {
    const record = data.customers.find((c) => c.id === customer.id);
    if (!record) throw new ApiError(404, "not_found", "Account not found.");
    record.addresses = change(record.addresses);
    return record.addresses;
  });
}

// POST /api/account/addresses { address, makeDefault? }: adds an address
// (the first one is where orders go by default)
export async function POST(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "addresses");
    const input = await readJson(req, z.object({ address: addressSchema, makeDefault: z.boolean().optional() }).strict());
    const addresses = await save(session.customerId, (list) => {
      if (list.length >= MAX_ADDRESSES) {
        throw new ApiError(422, "too_many", `You can save up to ${MAX_ADDRESSES} addresses. Remove one first.`);
      }
      return input.makeDefault ? [input.address, ...list] : [...list, input.address];
    });
    return json({ addresses }, { status: 201 });
  });
}

// PATCH /api/account/addresses { index }: makes an address the default
export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "addresses");
    const { index } = await readJson(req, z.object({ index: z.number().int().min(0).max(MAX_ADDRESSES) }).strict());
    const addresses = await save(session.customerId, (list) => {
      if (!list[index]) throw new ApiError(404, "not_found", "That address is no longer saved.");
      return [list[index], ...list.filter((_, i) => i !== index)];
    });
    return json({ addresses });
  });
}

// DELETE /api/account/addresses { index }
export async function DELETE(req: NextRequest) {
  return handle(async () => {
    const session = await guardWrite(req, "addresses");
    const { index } = await readJson(req, z.object({ index: z.number().int().min(0).max(MAX_ADDRESSES) }).strict());
    const addresses = await save(session.customerId, (list) => list.filter((_, i) => i !== index));
    return json({ addresses });
  });
}
