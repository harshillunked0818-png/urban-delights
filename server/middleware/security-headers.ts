import { defineHandler } from "nitro";
import { setResponseHeader } from "nitro/h3";

/**
 * Baseline security headers for every response (API + SPA shell).
 *
 * CSP (tightened):
 *  - `script-src 'self'` — no `'unsafe-inline'` / `'unsafe-eval'`. Production
 *    React builds need neither; Vite dev mode injects an inline preamble +
 *    HMR client, so in dev we additionally allow `'unsafe-inline'
 *    'unsafe-eval'` and `ws:`/`http://localhost:*` connects. Detection:
 *    NODE_ENV !== "production" (Vite sets this for `vite dev`).
 *  - `connect-src 'self'` (+ dev extras) — auth already proxies same-origin
 *    through /api/auth, so no cross-origin exfiltration channel.
 *  - `img-src 'self' data: blob: https://images.unsplash.com` — only the
 *    image host the menu actually uses (plus data: for the owner scanner
 *    upload, which is validated server-side).
 *  - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com` —
 *    inline styles are required by React style props / Radix; fonts CSS
 *    comes from Google Fonts.
 * `frame-ancestors 'none'` + X-Frame-Options block clickjacking; HSTS is
 * only sent over HTTPS.
 */
export default defineHandler(async (event, next) => {
  const isDev = process.env.NODE_ENV !== "production";
  const url = new URL(event.node?.req?.url ?? "/", "http://localhost");
  const isApiPath = url.pathname.startsWith("/api/");

  // Clickjacking protection: always on API responses (JSON must never be
  // framed). On HTML documents it's enforced in production, but omitted in
  // dev so the app can render inside the Dyad preview iframe — a DENY /
  // frame-ancestors 'none' header on the HTML shell makes the preview blank.
  const blockFraming = isApiPath || !isDev;

  setResponseHeader(event, "X-Content-Type-Options", "nosniff");
  if (blockFraming) {
    setResponseHeader(event, "X-Frame-Options", "DENY");
  }
  setResponseHeader(event, "Referrer-Policy", "strict-origin-when-cross-origin");
  setResponseHeader(
    event,
    "Content-Security-Policy",
    [
      "default-src 'self'",
      isDev
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
        : "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https://images.unsplash.com",
      isDev
        ? "connect-src 'self' ws: http://localhost:* https://localhost:*"
        : "connect-src 'self'",
      ...(blockFraming ? ["frame-ancestors 'none'"] : []),
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  );
  const proto =
    event.node?.req?.headers?.["x-forwarded-proto"] ??
    (event.node?.req?.socket?.encrypted ? "https" : "http");
  if (proto === "https") {
    setResponseHeader(
      event,
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }

  await next();
});
