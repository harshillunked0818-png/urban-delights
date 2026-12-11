import { defineHandler } from "nitro";
import { sql } from "../../utils/db";
import { rowToSettings } from "../../utils/mappers";

export default defineHandler(async () => {
  const rows = await sql`SELECT * FROM owner_settings WHERE id = 1`;
  if (!rows.length) {
    // Public defaults only — no owner phone / account-holder name.
    return {
      businessName: "Urban Delights",
      upiId: "kesarifoods@okhdfcbank",
      bankName: "HDFC Bank",
      scannerImageUrl: "",
      acceptUpi: true,
      acceptCash: true,
      acceptCardAtCounter: true,
    };
  }
  return rowToSettings(rows[0], false);
});
