import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRequestURL, getRouterParam } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToOrder, rowToPublicOrder } from "../../../utils/mappers";
import { getSessionFromCookie, isVerifiedAllowlistedOwner } from "../../../utils/session";
import { enforceOrderLookupRateLimit } from "../../../utils/rateLimit";
import { isTokenExpired, verifyOrderToken } from "../../../utils/orderToken";

export default defineHandler(async (event) => {
  await enforceOrderLookupRateLimit(event);

  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "Order id is required" });
  }

  // The short, guessable order number (UD-1000…UD-9999) must never be a
  // public lookup key — it would let anyone enumerate every order.
  if (/^UD-\d{4}$/i.test(id)) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }

  const rows = await sql`SELECT * FROM orders WHERE id = ${id} LIMIT 1`;
  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  const row = rows[0];

  // Owner (verified + allowlisted session) gets the full record. An
  // unverified session claiming an owner's email must never unlock PII.
  const url = getRequestURL(event);
  const cookie = getRequestHeader(event, "cookie") ?? null;
  const session = await getSessionFromCookie(cookie, url.protocol === "http:").catch(() => null);
  if (session?.user && (await isVerifiedAllowlistedOwner(session.user))) {
    return rowToOrder(row);
  }

  // Customer who created the order holds its unguessable capability token.
  // Sent in the `x-order-token` header (never the URL, so it stays out of
  // logs/history). Timing-safe hash comparison; expired tokens fall back
  // to the stripped public view.
  const token = getRequestHeader(event, "x-order-token") ?? null;
  if (token && !isTokenExpired(row) && verifyOrderToken(token, row.access_token)) {
    return rowToOrder(row);
  }

  // Everyone else gets the stripped public view — no PII, no payment refs.
  return rowToPublicOrder(row);
});
