import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { requireOwner } from "../../../../utils/session";

/** Owner-only: permanently delete a dish from the menu. */
export default defineHandler(async (event) => {
  await requireOwner(event);
  const id = getRouterParam(event, "id");
  const rows = await sql`
    DELETE FROM menu_items WHERE id = ${id} RETURNING id`;
  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Menu item not found" });
  }
  return { ok: true, id };
});
