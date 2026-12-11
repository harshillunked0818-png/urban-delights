import { defineHandler } from "nitro";
import { getRequestHeaders, getRequestURL, readRawBody } from "nitro/h3";
import {
  isAllowlistedEmail,
  normalizeAuthCookieHeader,
} from "../../../utils/session";
import { enforceAuthRateLimit } from "../../../utils/rateLimit";

const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL;

const FORWARDED_REQUEST_HEADERS = new Set([
  "accept",
  "accept-language",
  "authorization",
  "content-type",
  "cookie",
  "origin",
  "referer",
  "user-agent",
  "x-forwarded-for",
]);

export default defineHandler(async (event) => {
  // Throttle sign-in / sign-up attempts through the proxy (credential
  // stuffing, registration probing). GETs (session checks) are exempt.
  if (event.method === "POST") {
    try {
      enforceAuthRateLimit(event);
    } catch {
      return new Response(
        JSON.stringify({ message: "Too many requests. Please try again shortly." }),
        { status: 429, headers: { "content-type": "application/json" } },
      );
    }
  }

  const url = getRequestURL(event);
  const isHttp = url.protocol === "http:";
  const upstreamPath = url.pathname.startsWith("/api/auth")
    ? url.pathname.slice("/api/auth".length) || "/"
    : url.pathname;
  const upstreamUrl = `${NEON_AUTH_BASE_URL}${upstreamPath}${url.search}`;

  const forwardedHeaders = new Headers();
  const incomingHeaders = getRequestHeaders(event);

  for (const [key, value] of Object.entries(incomingHeaders)) {
    const headerName = key.toLowerCase();
    if (!value || !FORWARDED_REQUEST_HEADERS.has(headerName)) {
      continue;
    }
    forwardedHeaders.set(headerName, value);
  }

  const cookieHeader = forwardedHeaders.get("cookie");
  if (cookieHeader) {
    const normalizedCookie = normalizeAuthCookieHeader(cookieHeader, isHttp);
    if (normalizedCookie) {
      forwardedHeaders.set("cookie", normalizedCookie);
    } else {
      forwardedHeaders.delete("cookie");
    }
  }

  const method = event.method;
  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : ((await readRawBody(event, false)) as BodyInit | undefined);

  // Owner-only registration: public sign-up is closed. Only emails on the
  // owner allowlist may create an account, on ANY sign-up path — gating just
  // /sign-up/email would let social sign-in (which auto-creates accounts)
  // bypass the restriction entirely. There is no shared account counter to
  // race: the allowlist check is per-email, so concurrent sign-ups cannot
  // slip past a cap. Block before forwarding so no unauthorized account is
  // ever created upstream.
  const isSignUpPath =
    upstreamPath === "/sign-up" || upstreamPath.startsWith("/sign-up/");
  const isSocialSignInPath =
    upstreamPath === "/sign-in/social" || upstreamPath.startsWith("/sign-in/social/");
  if (method === "POST" && (isSignUpPath || isSocialSignInPath)) {
    let email = "";
    try {
      const parsed = JSON.parse(body?.toString() ?? "{}");
      email = typeof parsed?.email === "string" ? parsed.email : "";
    } catch {
      email = "";
    }
    // Social sign-in carries no email in the request body (the provider
    // supplies it after the redirect), so it cannot be allowlist-checked
    // here — and it would auto-create an account. Block it outright; owners
    // sign in with email + password.
    const allowed =
      isSignUpPath && email ? await isAllowlistedEmail(email) : false;
    if (!allowed) {
      return new Response(
        JSON.stringify({
          code: "OWNER_REGISTRATION_CLOSED",
          message:
            "Owner registration is closed. Only authorized owner accounts can sign in.",
        }),
        { status: 403, headers: { "content-type": "application/json" } },
      );
    }
  }

  const upstream = await fetch(upstreamUrl, {
    method,
    headers: forwardedHeaders,
    body,
    redirect: "manual",
  });

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "set-cookie") {
      responseHeaders.set(key, value);
    }
  });

  const setCookies =
    typeof (upstream.headers as any).getSetCookie === "function"
      ? (upstream.headers as any).getSetCookie()
      : [];

  for (let c of setCookies as string[]) {
    if (isHttp) {
      c = c
        .replaceAll("__Secure-", "__Secure_")
        .replaceAll("__Host-", "__Host_");
      c = c
        .replaceAll("; Secure", "")
        .replaceAll(";Secure", "")
        .replaceAll("; Partitioned", "")
        .replaceAll(";Partitioned", "");
      c = c.replace(/;[ ]*Domain=[^;]*/gi, "");
      c = c
        .replaceAll("; SameSite=None", "; SameSite=Lax")
        .replaceAll(";SameSite=None", ";SameSite=Lax");
    }
    responseHeaders.append("set-cookie", c);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
});
