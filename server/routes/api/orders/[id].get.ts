import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToOrder } from "../../../utils/mappers";

export default defineHandler(async (event) => {
  const id = getRouterParam(event, "id");
  const rows = await sql`
    SELECT * FROM orders WHERE id = ${id} OR order_number = ${id} LIMIT 1`;
  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Order not found" });
  }
  return rowToOrder(rows[0]);
});
