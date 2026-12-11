import { createError, getRequestHeader } from "nitro/h3";
import { sql } from "./db";

/**
 * Shared-store fixed-window rate limiter (Neon-backed).
 *
 * Why not in-memory + first X-Forwarded-For hop?
 *  - First hop is client-supplied: without a trusted proxy overwriting it,
 *    an attacker rotates a fake IP per request for unlimited attempts.
 *  - In-memory buckets reset on cold starts and don't coordinate across
 *    serverless instances.
 *
 * Client IP resolution (most-trusted first):
 *  1. `x-vercel-forwarded-for` — set by Vercel's edge, not client-spoofable
 *     when deployed there.
 *  2. `x-real-ip` — set by the platform/proxy (Nitro/Vercel), single value.
 *  3. LAST hop of `x-forwarded-for` — the hop appended by the nearest
 *     trusted proxy; earlier hops are client-controlled.
 *  4. Socket remote address.
 * If none resolve, we fail closed to a single shared "unknown" bucket so
 * missing headers cannot be used to bypass limits.
 *
 * Buckets live in `rate_limit_buckets` (bucket, client_key) with an atomic
 * upsert, so limits hold across instances and restarts. A best-effort
 * in-memory fallback applies only if the DB is unreachable (still keyed on
 * the trusted IP above) — never silently unlimited.
 */

const WINDOW_MS = 60_000;

function firstValue(v: string | undefined): string | null {
  if (!v) return null;
  const s = v.split(",")[0].trim();
  return s || null;
}

function lastValue(v: string | undefined): string | null {
  if (!v) return null;
  const parts = v.split(",").map((p) => p.trim()).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : null;
}

export function clientIp(event: any): string {
  const vercel = firstValue(getRequestHeader(event, "x-vercel-forwarded-for"));
  if (vercel) return vercel;
  const real = firstValue(getRequestHeader(event, "x-real-ip"));
  if (real) return real;
  const forwarded = getRequestHeader(event, "x-forwarded-for");
  const last = lastValue(forwarded);
  if (last) return last;
  const socketIp =
    event?.node?.req?.socket?.remoteAddress ||
    event?.node?.req?.connection?.remoteAddress;
  if (socketIp) return String(socketIp);
  return "unknown";
}

// --- in-memory fallback (only when DB unreachable) ---
interface Bucket { count: number; resetAt: number }
const memBuckets = new Map<string, Map<string, Bucket>>();

function memHit(bucket: string, key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  let perIp = memBuckets.get(bucket);
  if (!perIp) { perIp = new Map(); memBuckets.set(bucket, perIp); }
  const entry = perIp.get(key);
  if (!entry || entry.resetAt <= now) {
    perIp.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

/** Throws 429 once `max` requests arrive within the window for this bucket+IP. */
export async function enforceRateLimit(
  event: any,
  bucket: string,
  max: number,
  windowMs: number = WINDOW_MS,
): Promise<void> {
  const key = clientIp(event);
  const resetAt = new Date(Date.now() + windowMs);
  try {
    const rows = await sql`
      INSERT INTO rate_limit_buckets (bucket, client_key, count, reset_at)
      VALUES (${bucket}, ${key}, 1, ${resetAt.toISOString()})
      ON CONFLICT (bucket, client_key) DO UPDATE SET
        count = CASE WHEN rate_limit_buckets.reset_at <= now()
                     THEN 1 ELSE rate_limit_buckets.count + 1 END,
        reset_at = CASE WHEN rate_limit_buckets.reset_at <= now()
                        THEN EXCLUDED.reset_at ELSE rate_limit_buckets.reset_at END
      RETURNING count`;
    const count = Number(rows[0]?.count ?? 1);
    if (count > max) {
      throw createError({
        statusCode: 429,
        statusMessage: "Too many requests. Please try again shortly.",
      });
    }
  } catch (e: any) {
    if (e?.statusCode === 429) throw e;
    // DB unreachable: fall back to in-memory (still limited, never unlimited).
    if (memHit(bucket, key, max, windowMs)) {
      throw createError({
        statusCode: 429,
        statusMessage: "Too many requests. Please try again shortly.",
      });
    }
  }
}

/** Order lookup — the enumeration-sensitive endpoint. */
export async function enforceOrderLookupRateLimit(event: any) {
  await enforceRateLimit(event, "order-lookup", 30);
}

/** Order creation — generous for a real customer, hostile to floods. */
export async function enforceOrderCreateRateLimit(event: any) {
  await enforceRateLimit(event, "order-create", 10);
}

/** Waiter calls — a table rarely needs more than a few per minute. */
export async function enforceWaiterCallRateLimit(event: any) {
  await enforceRateLimit(event, "waiter-call", 10);
}

/** Payment claims — one claim per order is normal; bursts are abuse. */
export async function enforcePaymentClaimRateLimit(event: any) {
  await enforceRateLimit(event, "payment-claim", 10);
}

/** Auth sign-in attempts — slows credential stuffing through the proxy. */
export async function enforceAuthRateLimit(event: any) {
  await enforceRateLimit(event, "auth", 20);
}
