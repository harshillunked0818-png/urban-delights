import { defineHandler } from "nitro";
import { getRequestHeaders, getRequestURL, readRawBody } from "nitro/h3";
import { normalizeAuthCookieHeader } from "../../../utils/session";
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
      await enforceAuthRateLimit(event);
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

  // Registration is open: anyone may create an account and sign in to the
  // Owner Console (the previous owner allowlist cap was removed at the
  // owner's request). Requests are forwarded to Neon Auth as-is.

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
