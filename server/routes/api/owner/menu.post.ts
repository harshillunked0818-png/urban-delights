import { defineHandler } from "nitro";
import { readBody } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToMenuItem } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";
import { validateMenuPayload } from "../../../utils/menuValidate";

/** Owner-only: add a new dish to the menu. */
export default defineHandler(async (event) => {
  await requireOwner(event);
  const body = await readBody<any>(event);
  const p = validateMenuPayload(body, { partial: false });

  const id = `ud-${crypto.randomUUID()}`;

  // New dishes go to the end of the menu unless the owner set a sort order.
  let sortOrder = p.sortOrder ?? 0;
  if (!sortOrder) {
    const maxRows = await sql`SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM menu_items`;
    sortOrder = Number(maxRows[0]?.max_order ?? 0) + 1;
  }

  const rows = await sql`
    INSERT INTO menu_items (
      id, name, hindi_name, category, price, description, image, is_veg,
      is_jain_available, spice_level, is_chef_special, is_best_seller,
      prep_time_minutes, calories, tags, options, status, sort_order
    ) VALUES (
      ${id},
      ${p.name},
      ${p.hindiName ?? null},
      ${p.category},
      ${p.price},
      ${p.description ?? ""},
      ${p.image ?? ""},
      ${p.isVeg ?? true},
      ${p.isJainAvailable ?? false},
      ${p.spiceLevel ?? 1},
      ${p.isChefSpecial ?? false},
      ${p.isBestSeller ?? false},
      ${p.prepTimeMinutes ?? 10},
      ${p.calories ?? null},
      ${JSON.stringify(p.tags ?? [])}::jsonb,
      ${p.options ? JSON.stringify(p.options) : null}::jsonb,
      ${p.status ?? "available"},
      ${sortOrder}
    )
    RETURNING *`;

  return rowToMenuItem(rows[0]);
});
