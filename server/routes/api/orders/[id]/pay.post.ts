import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { rowToOrder } from "../../../../utils/mappers";

export default defineHandler(async (event) => {
  const id = getRouterParam(event, "id");
  const body = await readBody<any>(event);
  const paymentId = body?.paymentId ? String(body.paymentId).trim() : null;

  const rows = await sql`
    UPDATE orders SET
      payment_status = 'paid',
      payment_id = COALESCE(${paymentId}, payment_id),
      paid_at = now()
    WHERE id = ${id} OR order_number = ${id}
    RETURNING *`;

  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  return rowToOrder(rows[0]);
});
