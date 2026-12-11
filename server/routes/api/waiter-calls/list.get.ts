import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";
import { rowToWaiterCall } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

export default defineHandler(async (event) => {
  await requireOwner(event);
  const rows = await sql`SELECT * FROM waiter_calls ORDER BY created_at DESC LIMIT 100`;
  return rows.map(rowToWaiterCall);
});
