import { defineHandler } from "nitro";
import {
  createError,
  getRequestHeader,
  getRequestURL,
} from "nitro/h3";
import {
  getSessionFromCookie,
  isVerifiedAllowlistedOwner,
} from "../utils/session";

/**
 * Owner-only API surface. Everything else under /api/ is the public customer
 * flow (order creation, waiter calls, payment claims, public settings).
 *
 * This middleware is the fail-closed gate for the owner surface:
 *  - a valid session is required,
 *  - the session email must be BOTH on the owner allowlist AND verified
 *    (the same rule `requireOwner` enforces per-handler — defense in depth,
 *    so a future handler that forgets `requireOwner` is still protected),
 *  - mutating requests must be same-origin (CSRF defense for the
 *    cookie-authenticated owner mutations).
 *
 * The verified owner user is stored on `event.context.ownerUser` for any
 * handler that wants it; per-handler `requireOwner` calls remain as
 * defense-in-depth.
 */
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Owner-only paths. The public customer endpoints are POST /api/orders,
 * POST /api/waiter-calls, POST /api/orders/:id/pay and GET /api/orders/:id
 * (stripped public view) — none of those match here. Individual order
 * PATCH/DELETE and waiter-call PATCH/DELETE are owner mutations.
 */
function isOwnerPath(pathname: string): boolean {
  if (pathname === "/api/orders/list" || pathname === "/api/waiter-calls/list") {
    return true;
  }
  if (pathname.startsWith("/api/owner/")) return true;
  if (/^\/api\/waiter-calls\/[^/]+$/.test(pathname)) return true;
  return false;
}

/** Owner mutations on a single order (PATCH/DELETE) — GET stays public. */
function isOwnerOrderMutation(method: string, pathname: string): boolean {
  if (method === "GET" || method === "HEAD") return false;
  return /^\/api\/orders\/[^/]+$/.test(pathname);
}

/**
 * CSRF defense for cookie-authenticated mutations: when an Origin header is
 * present it must match the request's own origin. Browsers always send
 * Origin on cross-origin POSTs, and same-origin fetch/XHR sends it too, so
 * legitimate owner calls from the app pass while cross-site forgeries fail.
 * Requests with no Origin (curl, server-to-server) are not browser CSRF and
 * are left to the session check.
 */
function assertSameOrigin(event: any) {
  const origin = getRequestHeader(event, "origin");
  if (!origin) return;
  const url = getRequestURL(event);
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw createError({ statusCode: 403, statusMessage: "Forbidden origin" });
  }
  if (originHost !== url.host) {
    throw createError({ statusCode: 403, statusMessage: "Forbidden origin" });
  }
}

export default defineHandler(async (event) => {
  const url = getRequestURL(event);
  const pathname = url.pathname;

  if (!pathname.startsWith("/api/")) return;
  if (!isOwnerPath(pathname) && !isOwnerOrderMutation(event.method, pathname)) {
    return;
  }

  // CSRF: owner mutations must be same-origin.
  if (MUTATING_METHODS.has(event.method)) {
    assertSameOrigin(event);
  }

  const cookie = getRequestHeader(event, "cookie") ?? null;
  const session = await getSessionFromCookie(
    cookie,
    url.protocol === "http:",
  );
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }
  const isOwner = await isVerifiedAllowlistedOwner(session.user);
  if (!isOwner) {
    throw createError({
      statusCode: 403,
      statusMessage: "This account is not an authorized owner.",
    });
  }
  (event.context as any).ownerUser = session.user;
});
