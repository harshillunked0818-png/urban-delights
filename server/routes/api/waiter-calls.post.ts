import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../utils/db";
import { rowToWaiterCall } from "../../utils/mappers";

export default defineHandler(async (event) => {
  const body = await readBody<any>(event);
  if (!body?.tableNumber) {
    throw createError({ statusCode: 400, statusMessage: "tableNumber is required" });
  }
  const id = `call-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const rows = await sql`
    INSERT INTO waiter_calls (id, table_number, type, message)
    VALUES (${id}, ${body.tableNumber}, ${body.type ?? "waiter"}, ${body.message ?? null})
    RETURNING *`;
  return rowToWaiterCall(rows[0]);
});
