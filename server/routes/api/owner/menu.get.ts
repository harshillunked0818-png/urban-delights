import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";
import { rowToMenuItem } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

/** Owner-only: every dish, including hidden ones (for the Menu Manager). */
export default defineHandler(async (event) => {
  await requireOwner(event);
  const rows = await sql`
    SELECT * FROM menu_items
    ORDER BY sort_order ASC, created_at ASC`;
  return rows.map(rowToMenuItem);
});
