import { defineHandler } from "nitro";
import { readBody } from "nitro/h3";
import { sql } from "../../utils/db";
import { rowToWaiterCall } from "../../utils/mappers";
import { enforceWaiterCallRateLimit } from "../../utils/rateLimit";
import {
  badRequest,
  optionalString,
  requireEnum,
  requireString,
} from "../../utils/validate";

const VALID_CALL_TYPES = ["water", "bill", "waiter", "clean", "custom"] as const;

export default defineHandler(async (event) => {
  await enforceWaiterCallRateLimit(event);

  const body = await readBody<any>(event);
  if (!body || typeof body !== "object") {
    badRequest("Invalid waiter-call payload");
  }

  const tableNumber = requireString(body.tableNumber, "Table number", 20);
  const type = requireEnum(body.type ?? "waiter", VALID_CALL_TYPES, "call type");
  const message = optionalString(body.message, "Message", 500);

  const id = `call-${crypto.randomUUID()}`;
  const rows = await sql`
    INSERT INTO waiter_calls (id, table_number, type, message)
    VALUES (${id}, ${tableNumber}, ${type}, ${message})
    RETURNING *`;
  return rowToWaiterCall(rows[0]);
});
