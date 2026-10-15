import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Short-lived signed URLs for private uploads (custom stickers).
 * The route also checks that the signed-in user owns the file, so a leaked URL is useless
 * to anyone else and expires on its own.
 */

function secret(): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET is not set");
    return "dev-only-insecure-secret";
  }
  return s;
}

const sign = (payload: string) =>
  createHmac("sha256", `${secret()}:signed-url`).update(payload).digest("base64url");

export function signStickerUrl(id: string, ttlSeconds = 60 * 60): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  return `/api/stickers/${id}?exp=${exp}&sig=${sign(`${id}.${exp}`)}`;
}

export function verifyStickerSignature(id: string, exp: string | null, sig: string | null): boolean {
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(`${id}.${exp}`));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
