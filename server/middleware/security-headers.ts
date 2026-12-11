import { defineHandler } from "nitro";
import { setResponseHeader } from "nitro/h3";

/**
 * Baseline security headers for every response (API + SPA shell).
 *
 * CSP is kept compatible with this app: it loads Google Fonts, Unsplash
 * images, and inline styles from the component library. `frame-ancestors
 * 'none'` + X-Frame-Options block clickjacking; HSTS is only sent over
 * HTTPS (browsers ignore it over HTTP anyway, but sending it there is
 * pointless noise).
 */
export default defineHandler(async (event, next) => {
  setResponseHeader(event, "X-Content-Type-Options", "nosniff");
  setResponseHeader(event, "X-Frame-Options", "DENY");
  setResponseHeader(event, "Referrer-Policy", "strict-origin-when-cross-origin");
  setResponseHeader(
    event,
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  );

  const url = new URL(event.node?.req?.url ?? "/", "http://localhost");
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
