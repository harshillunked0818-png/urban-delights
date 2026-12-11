import { defineHandler } from "nitro";
import { getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToWaiterCall } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

export default defineHandler(async (event) => {
  await requireOwner(event);
  const id = getRouterParam(event, "id");
  const body = await readBody<any>(event);
  const rows = await sql`
    UPDATE waiter_calls SET resolved = ${body?.resolved ?? true}
    WHERE id = ${id}
    RETURNING *`;
  return rows.length ? rowToWaiterCall(rows[0]) : { ok: true };
});
