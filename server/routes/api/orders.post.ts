import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../utils/db";
import { rowToOrder } from "../../utils/mappers";
import { priceOrder, PricingError } from "../../utils/pricing";
import { enforceOrderCreateRateLimit } from "../../utils/rateLimit";
import { hashOrderToken, tokenExpiryDate } from "../../utils/orderToken";
import {
  badRequest,
  optionalString,
  requireString,
} from "../../utils/validate";

const VALID_ORDER_TYPES = ["dine-in", "takeaway", "delivery"];
const VALID_PAYMENT_METHODS = ["UPI / QR", "Cash on Counter", "Card"];

export default defineHandler(async (event) => {
  await enforceOrderCreateRateLimit(event);

  const body = await readBody<any>(event);
  if (!body || typeof body !== "object") {
    badRequest("Invalid order payload");
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    badRequest("Order must have items");
  }
  if (body.items.length > 50) {
    badRequest("Order has too many distinct items");
  }

  // Bounded, typed customer fields — oversized/abusive payloads are rejected
  // before they reach the database.
  const customerName = requireString(body.customerName, "Customer name", 100);
  const customerPhone = requireString(body.customerPhone, "Customer phone", 30);
  const deliveryAddress = optionalString(body.deliveryAddress, "Delivery address", 500);
  const notes = optionalString(body.notes, "Notes", 500);
  const tableNumber = optionalString(body.tableNumber, "Table number", 20);

  const orderType = VALID_ORDER_TYPES.includes(body.orderType)
    ? body.orderType
    : "dine-in";

  // SECURITY: never trust client-supplied prices or totals. Recompute the
  // entire bill server-side from the menu price list (see utils/pricing.ts):
  // item names/prices/images, option surcharges, promo discount, tax and
  // delivery fee all come from the server. body.subtotal / tax /
  // deliveryFee / discount / total and per-item prices are ignored.
  let priced;
  try {
    priced = await priceOrder({
      items: body.items,
      orderType,
      promoCode: body.promoCode,
    });
  } catch (e) {
    if (e instanceof PricingError) {
      throw createError({ statusCode: e.statusCode, statusMessage: e.message });
    }
    throw e;
  }

  const settingsRows = await sql`SELECT upi_id FROM owner_settings WHERE id = 1`;
  const ownerUpiId = settingsRows[0]?.upi_id ?? "";

  // Cryptographic IDs — never Math.random() for anything an attacker could
  // predict. The order number stays a short human reference (UD-XXXX) but is
  // never accepted as a public lookup key (see orders/[id].get.ts).
  const id = `ord-${crypto.randomUUID()}`;

  // Single-use welcome codes: FIRSTBITE may be redeemed once per phone
  // number. Reserve the redemption atomically before inserting the order
  // (PK on (promo_code, phone_key) makes concurrent reuse impossible).
  const promoCode =
    typeof body.promoCode === "string" ? body.promoCode.trim().toUpperCase() : "";
  const phoneKey = customerPhone.replace(/\D/g, "").slice(-10);
  let promoReserved = false;
  if (promoCode === "FIRSTBITE" && phoneKey) {
    const reserved = await sql`
      INSERT INTO promo_redemptions (promo_code, phone_key, order_id)
      VALUES (${promoCode}, ${phoneKey}, ${id})
      ON CONFLICT (promo_code, phone_key) DO NOTHING
      RETURNING order_id`;
    if (!reserved.length) {
      throw createError({
        statusCode: 400,
        statusMessage: "This welcome code has already been used for this phone number.",
      });
    }
    promoReserved = true;
  }
  const orderNumber = `UD-${Math.floor(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000)}`;
  // Unguessable capability token: only the creator receives it, and it is
  // the sole credential for viewing the full order record publicly.
  // Only its SHA-256 hash is stored (with a 30-day expiry) — a DB leak no
  // longer hands over live tokens.
  const accessToken = crypto.randomUUID();
  const accessTokenHash = hashOrderToken(accessToken);
  const accessTokenExpiresAt = tokenExpiryDate();

  const estimatedMinutes =
    Number.isInteger(Number(body.estimatedMinutes)) &&
    Number(body.estimatedMinutes) >= 1 &&
    Number(body.estimatedMinutes) <= 240
      ? Number(body.estimatedMinutes)
      : orderType === "delivery"
        ? 35
        : 18;

  let rows;
  try {
    rows = await sql`
    INSERT INTO orders (
      id, order_number, access_token, access_token_expires_at, order_type, table_number, customer_name, customer_phone,
      delivery_address, items, subtotal, tax, delivery_fee, discount, total,
      status, estimated_minutes, notes, payment_method, payment_status, paid_to_upi_id
    ) VALUES (
      ${id},
      ${orderNumber},
      ${accessTokenHash},
      ${accessTokenExpiresAt.toISOString()},
      ${orderType},
      ${tableNumber},
      ${customerName},
      ${customerPhone},
      ${deliveryAddress},
      ${JSON.stringify(priced.items)}::jsonb,
      ${priced.subtotal},
      ${priced.tax},
      ${priced.deliveryFee},
      ${priced.discount},
      ${priced.total},
      'received',
      ${estimatedMinutes},
      ${notes},
      ${VALID_PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : "UPI / QR"},
      'pending',
      ${ownerUpiId}
    )
    RETURNING *`;
  } catch (e) {
    // Roll back the promo reservation so a failed insert doesn't burn the code.
    if (promoReserved) {
      await sql`DELETE FROM promo_redemptions WHERE promo_code = ${promoCode} AND phone_key = ${phoneKey} AND order_id = ${id}`.catch(() => undefined);
    }
    throw e;
  }

  // The creator gets the full record plus their capability token, so the
  // client can store it and re-fetch the full order later.
  return { ...rowToOrder(rows[0]), accessToken };
});
