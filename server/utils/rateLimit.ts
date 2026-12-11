import { createError, getRequestHeader } from "nitro/h3";

/**
 * Minimal in-memory fixed-window rate limiter, keyed by client IP (first
 * X-Forwarded-For hop, falling back to `x-real-ip`). Enough to blunt
 * enumeration / flooding bursts on a single-instance deployment; swap for a
 * shared store (Redis/Upstash) if scaled out.
 *
 * Each public endpoint gets its own bucket so one noisy endpoint cannot
 * starve the others.
 */
const WINDOW_MS = 60_000;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Map<string, Bucket>>();

function clientIp(event: any): string {
  const forwarded = getRequestHeader(event, "x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return getRequestHeader(event, "x-real-ip") ?? "unknown";
}

/** Throws 429 once `max` requests arrive within the window for this bucket+IP. */
export function enforceRateLimit(
  event: any,
  bucket: string,
  max: number,
  windowMs: number = WINDOW_MS,
) {
  const key = clientIp(event);
  const now = Date.now();

  let perIp = buckets.get(bucket);
  if (!perIp) {
    perIp = new Map();
    buckets.set(bucket, perIp);
  }

  const entry = perIp.get(key);
  if (!entry || entry.resetAt <= now) {
    perIp.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  entry.count += 1;
  if (entry.count > max) {
    throw createError({
      statusCode: 429,
      statusMessage: "Too many requests. Please try again shortly.",
    });
  }
}

/** Order lookup — the enumeration-sensitive endpoint. */
export function enforceOrderLookupRateLimit(event: any) {
  enforceRateLimit(event, "order-lookup", 30);
}

/** Order creation — generous for a real customer, hostile to floods. */
export function enforceOrderCreateRateLimit(event: any) {
  enforceRateLimit(event, "order-create", 10);
}

/** Waiter calls — a table rarely needs more than a few per minute. */
export function enforceWaiterCallRateLimit(event: any) {
  enforceRateLimit(event, "waiter-call", 10);
}

/** Payment claims — one claim per order is normal; bursts are abuse. */
export function enforcePaymentClaimRateLimit(event: any) {
  enforceRateLimit(event, "payment-claim", 10);
}

/** Auth sign-in attempts — slows credential stuffing through the proxy. */
export function enforceAuthRateLimit(event: any) {
  enforceRateLimit(event, "auth", 20);
}
