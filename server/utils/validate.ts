import { createError } from "nitro/h3";

/**
 * Small server-side input-validation helpers for the public endpoints.
 * Every public write path validates types and bounds string lengths here so
 * oversized/abusive payloads never reach the database.
 */

export function badRequest(message: string): never {
  throw createError({ statusCode: 400, statusMessage: message });
}

/** Coerce to a trimmed string, or "" when the value isn't a string. */
export function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Require a non-empty string of at most `max` chars; 400 otherwise. */
export function requireString(
  value: unknown,
  field: string,
  max: number,
): string {
  const s = asString(value);
  if (!s) badRequest(`${field} is required`);
  if (s.length > max) badRequest(`${field} is too long`);
  return s;
}

/** Optional string of at most `max` chars; null when absent/empty. */
export function optionalString(
  value: unknown,
  field: string,
  max: number,
): string | null {
  if (value === undefined || value === null || value === "") return null;
  const s = asString(value);
  if (!s) return null;
  if (s.length > max) badRequest(`${field} is too long`);
  return s;
}

/** Require the value to be one of the allowed enum values. */
export function requireEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    badRequest(`Invalid ${field}`);
  }
  return value as T;
}
