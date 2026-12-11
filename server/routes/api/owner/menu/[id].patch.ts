import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { rowToMenuItem } from "../../../../utils/mappers";
import { requireOwner } from "../../../../utils/session";
import { validateMenuPayload } from "../../../../utils/menuValidate";

/**
 * Owner-only: partial update of a dish. Used for availability toggles
 * ({ status: "hidden" | "available" }) and full edits from the Menu Manager.
 * Only fields present in the payload change; everything else is kept.
 */
export default defineHandler(async (event) => {
  await requireOwner(event);
  const id = getRouterParam(event, "id");
  const body = await readBody<any>(event);
  const p = validateMenuPayload(body, { partial: true });

  const rows = await sql`
    UPDATE menu_items SET
      name = COALESCE(${p.name ?? null}, name),
      hindi_name = CASE WHEN ${"hindiName" in p} THEN ${p.hindiName ?? null} ELSE hindi_name END,
      category = COALESCE(${p.category ?? null}, category),
      price = COALESCE(${p.price ?? null}, price),
      description = COALESCE(${p.description ?? null}, description),
      image = COALESCE(${p.image ?? null}, image),
      is_veg = COALESCE(${p.isVeg ?? null}, is_veg),
      is_jain_available = COALESCE(${p.isJainAvailable ?? null}, is_jain_available),
      spice_level = COALESCE(${p.spiceLevel ?? null}, spice_level),
      is_chef_special = COALESCE(${p.isChefSpecial ?? null}, is_chef_special),
      is_best_seller = COALESCE(${p.isBestSeller ?? null}, is_best_seller),
      prep_time_minutes = COALESCE(${p.prepTimeMinutes ?? null}, prep_time_minutes),
      calories = CASE WHEN ${"calories" in p} THEN ${p.calories ?? null} ELSE calories END,
      tags = CASE WHEN ${"tags" in p} THEN ${JSON.stringify(p.tags ?? [])}::jsonb ELSE tags END,
      options = CASE WHEN ${"options" in p} THEN ${p.options ? JSON.stringify(p.options) : null}::jsonb ELSE options END,
      status = COALESCE(${p.status ?? null}, status),
      sort_order = COALESCE(${p.sortOrder ?? null}, sort_order),
      updated_at = now()
    WHERE id = ${id}
    RETURNING *`;

  if (!rows.length) {
    throw createError({ statusCode: 404, statusMessage: "Menu item not found" });
  }
  return rowToMenuItem(rows[0]);
});
