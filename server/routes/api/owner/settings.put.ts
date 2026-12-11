import { defineHandler } from "nitro";
import { readBody } from "nitro/h3";
import { sql } from "../../../utils/db";
import { rowToSettings } from "../../../utils/mappers";
import { requireOwner } from "../../../utils/session";
import { badRequest, optionalString, requireString } from "../../../utils/validate";

/** Max scanner data-URL length (~1.5 MB image). Prevents multi-MB payloads
 *  being served to every customer on each visit. */
const MAX_SCANNER_URL_LENGTH = 2_000_000;
const SCANNER_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/;
const SCANNER_HTTPS_HOSTS = new Set(["images.unsplash.com"]);

function validateScannerImageUrl(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") badRequest("Scanner image must be a URL or uploaded image");
  const s = value.trim();
  if (!s) return "";
  if (s.length > MAX_SCANNER_URL_LENGTH) {
    badRequest("Scanner image is too large (max ~1.5 MB). Please use a smaller image.");
  }
  if (SCANNER_DATA_URL_RE.test(s)) return s;
  // Allowlisted https hosts only — no arbitrary external/tracking URLs.
  try {
    const u = new URL(s);
    if (u.protocol === "https:" && SCANNER_HTTPS_HOSTS.has(u.hostname)) return s;
  } catch { /* fall through to rejection */ }
  badRequest("Scanner image must be an uploaded PNG/JPEG/WebP image (max ~1.5 MB) or an allowlisted https image URL.");
}

function optionalBool(value: unknown, field: string, fallback: boolean): boolean {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "boolean") badRequest(`${field} must be true or false`);
  return value;
}

export default defineHandler(async (event) => {
  await requireOwner(event);
  const body = await readBody<any>(event);
  if (!body || typeof body !== "object") badRequest("Invalid settings payload");

  // Bounded, typed validation via the shared helpers (same as public endpoints).
  const businessName = requireString(body.businessName ?? "Urban Delights", "Business name", 100);
  const upiId = requireString(body.upiId, "UPI ID", 100);
  if (!upiId.includes("@")) {
    badRequest("UPI ID must contain @ — e.g. name@okhdfcbank");
  }
  const bankName = optionalString(body.bankName, "Bank name", 100) ?? "";
  const accountHolderName = optionalString(body.accountHolderName, "Account holder name", 100) ?? "";
  const accountNumber = optionalString(body.accountNumber, "Account number", 30) ?? "";
  const ifsc = optionalString(body.ifsc, "IFSC", 20) ?? "";
  const ownerPhone = optionalString(body.ownerPhone, "Owner phone", 30) ?? "";
  const settlementNote = optionalString(body.settlementNote, "Settlement note", 500) ?? "";
  const scannerImageUrl = validateScannerImageUrl(body.scannerImageUrl);
  const acceptUpi = optionalBool(body.acceptUpi, "Accept UPI", true);
  const acceptCash = optionalBool(body.acceptCash, "Accept Cash", true);
  const acceptCardAtCounter = optionalBool(body.acceptCardAtCounter, "Accept Card at Counter", true);

  const rows = await sql`
    UPDATE owner_settings SET
      business_name = ${businessName},
      upi_id = ${upiId},
      bank_name = ${bankName},
      account_holder_name = ${accountHolderName},
      account_number = ${accountNumber},
      ifsc = ${ifsc},
      scanner_image_url = ${scannerImageUrl},
      accept_upi = ${acceptUpi},
      accept_cash = ${acceptCash},
      accept_card_at_counter = ${acceptCardAtCounter},
      owner_phone = ${ownerPhone},
      settlement_note = ${settlementNote},
      updated_at = now()
    WHERE id = 1
    RETURNING *`;

  return rowToSettings(rows[0], true);
});
