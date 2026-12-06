import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, scryptSync, timingSafeEqual } from "node:crypto";

// Password storage: scrypt with a random 16-byte salt per password.
// Stored as "scrypt$N$salt$hash" so the cost can be raised later.

const N = 16384;
const KEY_LENGTH = 32;

function scrypt(password: string, salt: Buffer, length: number, cost: number) {
  return new Promise<Buffer>((resolve, reject) =>
    scryptCb(password, salt, length, { N: cost }, (error, key) => (error ? reject(error) : resolve(key))),
  );
}

const format = (salt: Buffer, key: Buffer) => ["scrypt", N, salt.toString("base64url"), key.toString("base64url")].join("$");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return format(salt, await scrypt(password, salt, KEY_LENGTH, N));
}

// Used once when the sample data is first written
export function hashPasswordSync(password: string): string {
  const salt = randomBytes(16);
  return format(salt, scryptSync(password, salt, KEY_LENGTH, { N }));
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, cost, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await scrypt(password, Buffer.from(salt, "base64url"), expected.length, Number(cost) || N);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// Takes the same time whether or not the account exists, so response times
// don't reveal which emails are registered
let dummy: string | undefined;
export async function verifyOrWaste(password: string, stored: string | undefined) {
  dummy ??= hashPasswordSync(randomBytes(12).toString("hex"));
  const ok = await verifyPassword(password, stored ?? dummy);
  return Boolean(stored) && ok;
}

// One-time tokens (email verification, password reset) are stored hashed
export const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");
export function newToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}
