import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../utils/db";
import { rowToOrder } from "../../utils/mappers";

export default defineHandler(async (event) => {
  const body = await readBody<any>(event);
  if (!body?.items?.length) {
    throw createError({ statusCode: 400, statusMessage: "Order must have items" });
  }
  if (!body?.customerName?.trim() || !body?.customerPhone?.trim()) {
    throw createError({ statusCode: 400, statusMessage: "Customer name and phone are required" });
  }

  const settingsRows = await sql`SELECT upi_id FROM owner_settings WHERE id = 1`;
  const ownerUpiId = settingsRows[0]?.upi_id ?? "";

  const id = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const orderNumber = `UD-${Math.floor(1000 + Math.random() * 9000)}`;

  const rows = await sql`
    INSERT INTO orders (
      id, order_number, order_type, table_number, customer_name, customer_phone,
      delivery_address, items, subtotal, tax, delivery_fee, discount, total,
      status, estimated_minutes, notes, payment_method, payment_status, paid_to_upi_id
    ) VALUES (
      ${id},
      ${orderNumber},
      ${body.orderType ?? "dine-in"},
      ${body.tableNumber ?? null},
      ${body.customerName},
      ${body.customerPhone},
      ${body.deliveryAddress ?? null},
      ${JSON.stringify(body.items)}::jsonb,
      ${Number(body.subtotal) || 0},
      ${Number(body.tax) || 0},
      ${Number(body.deliveryFee) || 0},
      ${Number(body.discount) || 0},
      ${Number(body.total) || 0},
      'received',
      ${Number(body.estimatedMinutes) || 18},
      ${body.notes ?? null},
      ${body.paymentMethod ?? "UPI / QR"},
      'pending',
      ${ownerUpiId}
    )
    RETURNING *`;

  return rowToOrder(rows[0]);
});
