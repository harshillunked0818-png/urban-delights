import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToSettings } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";

export default defineHandler(async (event) => {
  await requireOwner(event);
  const body = await readBody<any>(event);

  if (!body?.upiId || !String(body.upiId).includes("@")) {
    throw createError({
      statusCode: 400,
      statusMessage: "UPI ID must contain @ — e.g. name@okhdfcbank",
    });
  }

  const rows = await sql`
    UPDATE owner_settings SET
      business_name = ${body.businessName ?? "Urban Delights"},
      upi_id = ${String(body.upiId).trim()},
      bank_name = ${body.bankName ?? ""},
      account_holder_name = ${body.accountHolderName ?? ""},
      account_number = ${body.accountNumber ?? ""},
      ifsc = ${body.ifsc ?? ""},
      scanner_image_url = ${body.scannerImageUrl ?? ""},
      accept_upi = ${body.acceptUpi ?? true},
      accept_cash = ${body.acceptCash ?? true},
      accept_card_at_counter = ${body.acceptCardAtCounter ?? true},
      owner_phone = ${body.ownerPhone ?? ""},
      settlement_note = ${body.settlementNote ?? ""},
      updated_at = now()
    WHERE id = 1
    RETURNING *`;

  return rowToSettings(rows[0], true);
});
