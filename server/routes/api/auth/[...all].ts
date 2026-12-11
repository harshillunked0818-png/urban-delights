import { defineHandler } from "nitro";
import { getRequestHeaders, getRequestURL, readRawBody } from "nitro/h3";
import {
  canRegisterOwner,
  normalizeAuthCookieHeader,
} from "../../../utils/session";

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

  // Owner-only sign-up cap: at most 2 owner accounts may register, and only
  // allowlisted emails may register once the cap is reached. Block before
  // forwarding so no random Gmail/password account can ever be created.
  if (method === "POST" && upstreamPath === "/sign-up/email") {
    let email = "";
    try {
      const parsed = JSON.parse(body?.toString() ?? "{}");
      email = typeof parsed?.email === "string" ? parsed.email : "";
    } catch {
      email = "";
    }
    const allowed = email ? await canRegisterOwner(email) : false;
    if (!allowed) {
      return new Response(
        JSON.stringify({
          code: "OWNER_REGISTRATION_CLOSED",
          message:
            "Owner registration is closed. Only the two authorized owner accounts can sign in.",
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
