import { defineHandler } from "nitro";
import { sql } from "../../utils/db";
import { rowToMenuItem } from "../../utils/mappers";

/** Public menu: only dishes the owner has marked available. */
export default defineHandler(async () => {
  const rows = await sql`
    SELECT * FROM menu_items
    WHERE status = 'available'
    ORDER BY sort_order ASC, created_at ASC`;
  return rows.map(rowToMenuItem);
});
