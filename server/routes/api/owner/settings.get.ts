import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";
import { rowToSettings } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

export default defineHandler(async (event) => {
  await requireOwner(event);
  const rows = await sql`SELECT * FROM owner_settings WHERE id = 1`;
  return rowToSettings(rows[0], true);
});
