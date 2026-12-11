import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRequestURL } from "nitro/h3";
import { getSessionFromCookie } from "../utils/session";

const PUBLIC_PREFIXES = ["/api/auth/", "/api/auth-status", "/auth/"];

// Owner-only API prefixes (everything else under /api/ is public customer flow)
const OWNER_PREFIXES = [
  "/api/owner/",
  "/api/orders/list",
  "/api/waiter-calls/list",
];

export default defineHandler(async (event) => {
  const url = getRequestURL(event);
  const pathname = url.pathname;

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return;
  if (!pathname.startsWith("/api/")) return;
  if (!OWNER_PREFIXES.some((p) => pathname.startsWith(p))) return;

  const cookie = getRequestHeader(event, "cookie") ?? null;
  const session = await getSessionFromCookie(
    cookie,
    url.protocol === "http:",
  );
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }
  (event.context as any).userId = session.user.id;
});
