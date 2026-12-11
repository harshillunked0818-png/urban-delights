import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToOrder } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

const VALID_STATUSES = ["received", "preparing", "ready", "served", "completed", "cancelled"];
const VALID_PAYMENT_STATUSES = ["pending", "claimed", "paid"];

export default defineHandler(async (event) => {
  // Owner-only: this is the ONLY path that may set payment_status='paid'
  // (after the owner confirms money arrived in their bank / at the counter).
  await requireOwner(event);
  const id = getRouterParam(event, "id");
  const body = await readBody<any>(event);

  if (body?.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    throw createError({ statusCode: 400, statusMessage: "Invalid order status" });
  }
  if (
    body?.paymentStatus !== undefined &&
    !VALID_PAYMENT_STATUSES.includes(body.paymentStatus)
  ) {
    throw createError({ statusCode: 400, statusMessage: "Invalid payment status" });
  }

  const rows = await sql`
    UPDATE orders SET
      status = COALESCE(${body?.status ?? null}, status),
      payment_status = COALESCE(${body?.paymentStatus ?? null}, payment_status),
      payment_id = COALESCE(${body?.paymentId ?? null}, payment_id),
      paid_at = CASE WHEN ${body?.paymentStatus === "paid" ? true : false} THEN now() ELSE paid_at END,
      payment_verified_by_owner = COALESCE(${body?.paymentVerifiedByOwner ?? null}, payment_verified_by_owner)
    WHERE id = ${id} OR order_number = ${id}
    RETURNING *`;

  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  return rowToOrder(rows[0]);
});
