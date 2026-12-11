import { defineHandler } from "nitro";
import { getRouterParam } from "nitro/h3";
import { sql } from "../../../utils/db";
import { requireOwner } from "../../../utils/session";

export default defineHandler(async (event) => {
  await requireOwner(event);
  const id = getRouterParam(event, "id");
  await sql`DELETE FROM orders WHERE id = ${id} OR order_number = ${id}`;
  return { ok: true };
});
