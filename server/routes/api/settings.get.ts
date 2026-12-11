import { defineHandler } from "nitro";
import { sql } from "../../utils/db";
import { rowToSettings } from "../../utils/mappers";

export default defineHandler(async () => {
  const rows = await sql`SELECT * FROM owner_settings WHERE id = 1`;
  if (!rows.length) {
    return {
      businessName: "Urban Delights",
      upiId: "kesarifoods@okhdfcbank",
      bankName: "HDFC Bank",
      accountHolderName: "Urban Delights",
      scannerImageUrl: "",
      acceptUpi: true,
      acceptCash: true,
      acceptCardAtCounter: true,
      ownerPhone: "+91 98234 56789",
      settlementNote: "All UPI payments go directly to the owner bank account.",
    };
  }
  return rowToSettings(rows[0], false);
});
