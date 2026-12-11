import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { rowToOrder } from "../../../../utils/mappers";
import { enforcePaymentClaimRateLimit } from "../../../../utils/rateLimit";
import { optionalString } from "../../../../utils/validate";
import { isTokenExpired, verifyOrderToken } from "../../../../utils/orderToken";

export default defineHandler(async (event) => {
  await enforcePaymentClaimRateLimit(event);

  const id = getRouterParam(event, "id");
  if (!id || /^UD-\d{4}$/i.test(id)) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  const body = await readBody<any>(event);
  const paymentId = optionalString(body?.paymentId, "Payment reference", 100);
  // Token may arrive in the body (existing clients) or the x-order-token header.
  const token = body?.token ? String(body.token) : getRequestHeader(event, "x-order-token") ?? null;

  const existing = await sql`SELECT * FROM orders WHERE id = ${id} LIMIT 1`;
  if (!existing.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  const row = existing[0];

  // Only the order's creator (holding its capability token) may claim payment.
  // Timing-safe hash comparison; expired tokens are rejected.
  if (!token || isTokenExpired(row) || !verifyOrderToken(token, row.access_token)) {
    throw createError({ statusCode: 403, statusMessage: "Forbidden" });
  }

  // Customer claim only: records `claimed` + the reference ID. This can
  // never set `paid` — the owner confirms in their bank first (PATCH).
  const rows = await sql`
    UPDATE orders SET
      payment_status = 'claimed',
      payment_id = COALESCE(${paymentId}, payment_id),
      claimed_at = now()
    WHERE id = ${id}
    RETURNING *`;

  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  return rowToOrder(rows[0]);
});
