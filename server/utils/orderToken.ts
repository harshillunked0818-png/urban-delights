import { createHash, timingSafeEqual } from "node:crypto";

/** Capability tokens live 30 days, then the public full-record view closes. */
export const ORDER_TOKEN_TTL_DAYS = 30;

export function hashOrderToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenExpiryDate(from = new Date()): Date {
  return new Date(from.getTime() + ORDER_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/**
 * Timing-safe check of a presented token against the stored value.
 * New orders store only the SHA-256 hash; legacy rows still hold plaintext,
 * so accept either (hash comparison first, then legacy plaintext) — both
 * via timingSafeEqual. Legacy rows are migrated lazily by callers if desired.
 */
export function verifyOrderToken(presented: string | null | undefined, stored: string | null | undefined): boolean {
  if (!presented || !stored) return false;
  const hashed = hashOrderToken(presented);
  if (safeEqual(hashed, stored)) return true;
  // Legacy plaintext fallback (pre-hash rows). Still timing-safe.
  return safeEqual(presented, stored);
}

export function isTokenExpired(row: any): boolean {
  const exp = row?.access_token_expires_at;
  if (!exp) return false; // legacy rows without expiry: treat as non-expired until backfilled
  const t = exp instanceof Date ? exp.getTime() : new Date(exp).getTime();
  return Number.isFinite(t) && t <= Date.now();
}
