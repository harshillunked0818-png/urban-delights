import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";
import { rowToOrder } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

export default defineHandler(async (event) => {
  await requireOwner(event);
  const rows = await sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 200`;
  return rows.map(rowToOrder);
});
