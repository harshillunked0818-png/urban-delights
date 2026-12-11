import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { rowToOrder } from "../../../../utils/mappers";
import { enforcePaymentClaimRateLimit } from "../../../../utils/rateLimit";
import { optionalString } from "../../../../utils/validate";

export default defineHandler(async (event) => {
  enforcePaymentClaimRateLimit(event);

  const id = getRouterParam(event, "id");
  if (!id || /^UD-\d{4}$/i.test(id)) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  const body = await readBody<any>(event);
  const paymentId = optionalString(body?.paymentId, "Payment reference", 100);
  const token = body?.token ? String(body.token) : null;

  const existing = await sql`SELECT * FROM orders WHERE id = ${id} LIMIT 1`;
  if (!existing.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  const row = existing[0];

  // Only the order's creator (holding its capability token) may claim payment.
  if (!token || !row.access_token || token !== row.access_token) {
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
