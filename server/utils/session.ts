import { createError, getRequestHeader, getRequestURL } from "nitro/h3";
import { sql } from "./db";

const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL;

export async function isAllowlistedEmail(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const rows = await sql`SELECT email FROM owner_allowlist WHERE lower(email) = ${normalized} LIMIT 1`;
  return rows.length > 0;
}

/** True once at least one owner email has been allowlisted. */
export async function hasAllowlistedOwners(): Promise<boolean> {
  const rows = await sql`SELECT 1 FROM owner_allowlist LIMIT 1`;
  return rows.length > 0;
}

/**
 * A session is a trusted owner only when its email is BOTH on the owner
 * allowlist AND verified. Matching the allowlist by email alone would let
 * anyone who signs up claiming an owner's address (before the real owner
 * registers) pass the owner gate with an unverified session.
 */
export async function isVerifiedAllowlistedOwner(user: {
  email: string;
  emailVerified: boolean;
}): Promise<boolean> {
  if (user.emailVerified !== true) return false;
  return isAllowlistedEmail(user.email);
}

export type Session = {
  user: { id: string; name: string; email: string; emailVerified: boolean };
} | null;

function restoreUpstreamCookieName(name: string): string {
  if (name.startsWith("__Secure_")) {
    return `__Secure-${name.slice("__Secure_".length)}`;
  }
  if (name.startsWith("__Host_")) {
    return `__Host-${name.slice("__Host_".length)}`;
  }
  return name;
}

export function normalizeAuthCookieHeader(
  cookieHeader: string,
  isHttp: boolean,
): string {
  const parts = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  const normalized: string[] = [];
  const seenPreviewCookieNames = new Set<string>();

  for (const part of parts) {
    const separator = part.indexOf("=");
    const name = (separator === -1 ? part : part.slice(0, separator)).trim();
    const value = separator === -1 ? "" : part.slice(separator + 1);
    const isPreviewCookie =
      name.startsWith("__Secure_") || name.startsWith("__Host_");
    const isSecureCookie =
      name.startsWith("__Secure-") || name.startsWith("__Host-");

    if (isHttp) {
      if (isSecureCookie) {
        continue;
      }
      if (isPreviewCookie) {
        const restoredName = restoreUpstreamCookieName(name);
        if (seenPreviewCookieNames.has(restoredName)) {
          continue;
        }
        seenPreviewCookieNames.add(restoredName);
        normalized.push(`${restoredName}=${value}`);
        continue;
      }
    } else if (isPreviewCookie) {
      continue;
    }

    normalized.push(`${name}=${value}`);
  }

  return normalized.join("; ");
}

export async function getSessionFromCookie(
  cookieHeader: string | null,
  isHttp: boolean,
): Promise<Session> {
  if (!cookieHeader) return null;

  const cookie = normalizeAuthCookieHeader(cookieHeader, isHttp);
  if (!cookie) return null;

  const res = await fetch(`${NEON_AUTH_BASE_URL}/get-session`, {
    headers: { cookie },
  });
  if (!res.ok) return null;

  const session = (await res.json()) as Session;
  return session?.user ? session : null;
}

/**
 * Throws 401 unless the request carries a valid Neon Auth session whose
 * email is on the owner allowlist AND verified. A random Gmail sign-up —
 * or an unverified session claiming an owner's address — can never pass.
 */
export async function requireOwner(event: any) {
  const url = getRequestURL(event);
  const cookie = getRequestHeader(event, "cookie") ?? null;
  const session = await getSessionFromCookie(cookie, url.protocol === "http:");
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }
  if (session.user.emailVerified !== true) {
    throw createError({
      statusCode: 403,
      statusMessage: "Please verify your email before accessing owner settings.",
    });
  }
  const allowed = await isAllowlistedEmail(session.user.email);
  if (!allowed) {
    throw createError({
      statusCode: 403,
      statusMessage: "This account is not an authorized owner.",
    });
  }
  return session.user;
}
