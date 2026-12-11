// Server-side pricing — the single source of truth for order totals.
//
// The browser must NEVER be trusted for prices: it can send any number it
// wants. This module looks every item up by `menuItemId` in the server-held
// menu below, validates the chosen options against that item's real option
// list, validates promo codes against the server table, and recomputes
// subtotal / tax / delivery fee / discount / total from scratch.
//
// IMPORTANT: keep MENU_PRICES in sync with the customer-facing menu in
// src/data/restaurantData.ts (MENU_ITEMS). Prices here are what customers
// are actually charged.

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

export const MENU_PRICES: Record<string, ServerMenuItem> = {
  // Specials
  "kf-special-1": {
    id: "kf-special-1",
    name: "Royal Kesari Halwa",
    price: 180,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    options: [
      {
        name: "Serving Size",
        choices: [
          { label: "Regular (200g)", extraPrice: 0 },
          { label: "Family Tub (450g)", extraPrice: 160 },
        ],
      },
    ],
  },
  "kf-special-2": {
    id: "kf-special-2",
    name: "Kesari Handi Dum Biryani",
    price: 320,
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
    options: [
      {
        name: "Spice Preference",
        choices: [
          { label: "Royal Mild", extraPrice: 0 },
          { label: "Traditional Medium", extraPrice: 0 },
          { label: "Spicy Nizam Style", extraPrice: 0 },
        ],
      },
    ],
  },
  "kf-special-3": {
    id: "kf-special-3",
    name: "Paneer Lababdar Kesari",
    price: 310,
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
  },
  "kf-special-4": {
    id: "kf-special-4",
    name: "Ghee Roast Masala Dosa",
    price: 195,
    image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
  },

  // Starters & Chaat
  "kf-starter-1": {
    id: "kf-starter-1",
    name: "Amritsari Paneer Tikka",
    price: 260,
    image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
  },
  "kf-starter-2": {
    id: "kf-starter-2",
    name: "Old-Town Samosa Chaat",
    price: 130,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
  },
  "kf-starter-3": {
    id: "kf-starter-3",
    name: "Crispy Saffron Corn Seekh",
    price: 240,
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
  },
  "kf-starter-4": {
    id: "kf-starter-4",
    name: "Kesari Dahi Bhalla Royale",
    price: 150,
    image: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80",
  },

  // Mains & Curries
  "kf-main-1": {
    id: "kf-main-1",
    name: "Dal Kesari Makhani",
    price: 240,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?auto=format&fit=crop&w=800&q=80",
  },
  "kf-main-2": {
    id: "kf-main-2",
    name: "Kashmiri Shahi Dum Aloo",
    price: 230,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
  },
  "kf-main-3": {
    id: "kf-main-3",
    name: "Malai Kofta Dilkush",
    price: 280,
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
  },
  "kf-main-4": {
    id: "kf-main-4",
    name: "Pindi Chole Masala",
    price: 210,
    image: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80",
  },

  // Tiffin & South
  "kf-tiffin-1": {
    id: "kf-tiffin-1",
    name: "Ghee Podi Button Idlis (12 Pcs)",
    price: 160,
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
  },
  "kf-tiffin-2": {
    id: "kf-tiffin-2",
    name: "Kesari Special Onion Uttapam",
    price: 175,
    image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
  },

  // Breads
  "kf-bread-1": {
    id: "kf-bread-1",
    name: "Garlic Saffron Butter Naan",
    price: 65,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
  },
  "kf-bread-2": {
    id: "kf-bread-2",
    name: "Laccha Paratha Pudina",
    price: 60,
    image: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80",
  },
  "kf-bread-3": {
    id: "kf-bread-3",
    name: "Tandoori Roti Basket (4 Pcs)",
    price: 90,
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?auto=format&fit=crop&w=800&q=80",
  },

  // Desserts
  "kf-dessert-1": {
    id: "kf-dessert-1",
    name: "Gulab Jamun with Saffron Rabdi",
    price: 140,
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
  },
  "kf-dessert-2": {
    id: "kf-dessert-2",
    name: "Royal Matka Kulfi",
    price: 120,
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
  },

  // Beverages
  "kf-bev-1": {
    id: "kf-bev-1",
    name: "Kesari Badam Milk (Chilled/Hot)",
    price: 95,
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    options: [
      {
        name: "Temperature",
        choices: [
          { label: "Chilled with Ice", extraPrice: 0 },
          { label: "Hot & Frothy", extraPrice: 0 },
        ],
      },
    ],
  },
  "kf-bev-2": {
    id: "kf-bev-2",
    name: "Heritage Saffron Masala Chai",
    price: 50,
    image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
  },
  "kf-bev-3": {
    id: "kf-bev-3",
    name: "Royal Mango Lassi",
    price: 110,
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
  },
};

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

/**
 * Recompute an order's pricing entirely on the server.
 *
 * Only `menuItemId`, `quantity`, `selectedOptions` and `specialInstructions`
 * are taken from the client. Names, images and prices come from MENU_PRICES;
 * option surcharges come from the item's real option definitions; the promo
 * discount comes from PROMO_CODES. Any client-supplied price/total fields
 * are ignored by the caller.
 *
 * Throws PricingError (400) on unknown items, invalid quantities, invalid
 * options, or unknown promo codes.
 */
export function priceOrder(input: {
  items: unknown;
  orderType: unknown;
  promoCode?: unknown;
}): PricedOrder {
  const rawItems = input.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new PricingError("Order must have items");
  }
  if (rawItems.length > 50) {
    throw new PricingError("Order has too many distinct items");
  }

  const items: PricedOrderItem[] = rawItems.map((raw: any, index: number) => {
    const menuItemId = typeof raw?.menuItemId === "string" ? raw.menuItemId : "";
    const menuItem = MENU_PRICES[menuItemId];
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
