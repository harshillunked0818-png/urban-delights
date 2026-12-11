// Server-side pricing — the single source of truth for order totals.
//
// The browser must NEVER be trusted for prices: it can send any number it
// wants. This module loads the menu from the `menu_items` table (the same
// table the Owner Console's Menu Manager edits), validates the chosen
// options against each item's real option list, validates promo codes
// against the server table, and recomputes subtotal / tax / delivery fee /
// discount / total from scratch.
//
// Only dishes marked `available` in the Menu Manager can be ordered —
// hidden or deleted dishes are rejected here, so a stale cart can never
// sneak an unavailable dish through.

import { sql } from "./db";

export interface ServerMenuOptionChoice {
  label: string;
  extraPrice: number;
}

export interface ServerMenuOption {
  name: string;
  choices: ServerMenuOptionChoice[];
}

export interface ServerMenuItem {
  id: string;
  name: string;
  price: number;
  image: string;
  options?: ServerMenuOption[];
}

/** Promo codes the server honours, mapped to their discount percent. */
export const PROMO_CODES: Record<string, number> = {
  URBAN10: 10,
  FIRSTBITE: 15,
};

export const TAX_RATE = 0.05; // 5% GST
export const DELIVERY_FEE = 35;
export const FREE_DELIVERY_THRESHOLD = 500;

export interface PricedOrderItem {
  menuItemId: string;
  name: string;
  price: number; // server unit price (base + option surcharges)
  quantity: number;
  image: string;
  selectedOptions?: string[];
  specialInstructions?: string;
}

export interface PricedOrder {
  items: PricedOrderItem[];
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
}

export class PricingError extends Error {
  statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = "PricingError";
  }
}

const round2 = (n: number) => Number(n.toFixed(2));

/** Load every currently-available dish from the database, keyed by id. */
export async function loadAvailableMenu(): Promise<Map<string, ServerMenuItem>> {
  const rows = await sql`
    SELECT id, name, price, image, options
    FROM menu_items
    WHERE status = 'available'`;
  const menu = new Map<string, ServerMenuItem>();
  for (const row of rows as any[]) {
    menu.set(row.id, {
      id: row.id,
      name: row.name,
      price: Number(row.price),
      image: row.image ?? "",
      options: Array.isArray(row.options) ? row.options : undefined,
    });
  }
  return menu;
}

/**
 * Recompute an order's pricing entirely on the server.
 *
 * Only `menuItemId`, `quantity`, `selectedOptions` and `specialInstructions`
 * are taken from the client. Names, images and prices come from the
 * `menu_items` table; option surcharges come from the item's real option
 * definitions; the promo discount comes from PROMO_CODES. Any
 * client-supplied price/total fields are ignored by the caller.
 *
 * Throws PricingError (400) on unknown/unavailable items, invalid
 * quantities, invalid options, or unknown promo codes.
 */
export async function priceOrder(input: {
  items: unknown;
  orderType: unknown;
  promoCode?: unknown;
}): Promise<PricedOrder> {
  const rawItems = input.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new PricingError("Order must have items");
  }
  if (rawItems.length > 50) {
    throw new PricingError("Order has too many distinct items");
  }

  const menu = await loadAvailableMenu();

  const items: PricedOrderItem[] = rawItems.map((raw: any, index: number) => {
    const menuItemId = typeof raw?.menuItemId === "string" ? raw.menuItemId : "";
    const menuItem = menu.get(menuItemId);
    if (!menuItem) {
      throw new PricingError(`Unknown menu item: ${menuItemId || "(missing id)"}`);
    }

    const quantity = Number(raw?.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      throw new PricingError(`Invalid quantity for ${menuItem.name}`);
    }

    // Validate selected options against the item's real option groups and
    // add the server-side surcharges. Unknown labels are rejected rather
    // than silently priced at 0.
    const selectedOptions: string[] = Array.isArray(raw?.selectedOptions)
      ? raw.selectedOptions.filter((o: unknown) => typeof o === "string")
      : [];
    let extraPrice = 0;
    if (selectedOptions.length > 0) {
      const validLabels = new Map<string, number>();
      for (const opt of menuItem.options ?? []) {
        for (const choice of opt.choices) {
          validLabels.set(choice.label, choice.extraPrice);
        }
      }
      for (const label of selectedOptions) {
        const surcharge = validLabels.get(label);
        if (surcharge === undefined) {
          throw new PricingError(`Invalid option "${label}" for ${menuItem.name}`);
        }
        extraPrice += surcharge;
      }
    }

    const specialInstructions =
      typeof raw?.specialInstructions === "string" && raw.specialInstructions.trim()
        ? raw.specialInstructions.slice(0, 500)
        : undefined;

    return {
      menuItemId: menuItem.id,
      name: menuItem.name,
      price: menuItem.price + extraPrice,
      quantity,
      image: menuItem.image,
      ...(selectedOptions.length ? { selectedOptions } : {}),
      ...(specialInstructions ? { specialInstructions } : {}),
    };
  });

  const subtotal = round2(items.reduce((acc, i) => acc + i.price * i.quantity, 0));
  const tax = round2(subtotal * TAX_RATE);
  const deliveryFee =
    input.orderType === "delivery" && subtotal > 0
      ? subtotal > FREE_DELIVERY_THRESHOLD
        ? 0
        : DELIVERY_FEE
      : 0;

  let discount = 0;
  const promoCode =
    typeof input.promoCode === "string" ? input.promoCode.trim().toUpperCase() : "";
  if (promoCode) {
    const percent = PROMO_CODES[promoCode];
    if (percent === undefined) {
      throw new PricingError("Invalid promo code");
    }
    discount = round2((subtotal * percent) / 100);
  }

  const total = Math.max(0, round2(subtotal + tax + deliveryFee - discount));

  return { items, subtotal, tax, deliveryFee, discount, total };
}
