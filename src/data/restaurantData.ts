export interface MenuItem {
  id: string;
  name: string;
  hindiName?: string;
  category: "specials" | "starters" | "mains" | "tiffin" | "breads" | "desserts" | "beverages";
  price: number;
  description: string;
  image: string;
  isVeg: boolean;
  isJainAvailable?: boolean;
  spiceLevel: 1 | 2 | 3; // 1: Mild, 2: Medium, 3: Spicy
  isChefSpecial?: boolean;
  isBestSeller?: boolean;
  prepTimeMinutes: number;
  calories?: number;
  tags?: string[];
  options?: {
    name: string;
    choices: { label: string; extraPrice: number }[];
  }[];
  /** Owner-only fields (present on the full owner menu, absent publicly). */
  status?: "available" | "hidden";
  sortOrder?: number;
}

export interface RestaurantTable {
  id: number;
  tableNumber: string;
  section: "Heritage Verandah" | "Indoor AC Courtyard" | "Royal Booth" | "Garden Terrace";
  capacity: number;
  status: "available" | "occupied" | "reserved";
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedOptions?: string[];
  specialInstructions?: string;
}

export type OrderType = "dine-in" | "takeaway" | "delivery";
export type OrderStatus = "received" | "preparing" | "ready" | "served" | "completed" | "cancelled";

export interface Order {
  id: string;
  orderNumber: string; // e.g. "UD-1042"
  orderType: OrderType;
  tableNumber?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  items: OrderItem[];
  subtotal: number;
  tax: number; // 5% GST
  deliveryFee: number;
  discount: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  estimatedMinutes: number;
  notes?: string;
  paymentMethod: "UPI / QR" | "Cash on Counter" | "Card";
  paymentStatus: "paid" | "pending" | "claimed";
  paymentId?: string; // UPI txn / reference id entered by customer
  claimedAt?: string; // when the customer claimed payment (awaiting owner verification)
  paidAt?: string;
  paidToUpiId?: string; // owner's UPI ID the money was sent to
  paymentVerifiedByOwner?: boolean;
  accessToken?: string; // capability token returned only to the order creator
}

export interface OwnerSettings {
  businessName: string; // payee name shown in UPI apps
  upiId: string; // owner's UPI ID (VPA) — money lands directly in owner's bank
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifsc: string;
  scannerImageUrl?: string; // owner's own printed scanner / QR standee photo
  acceptUpi: boolean;
  acceptCash: boolean;
  acceptCardAtCounter: boolean;
  ownerPhone: string;
  settlementNote: string;
}

export const DEFAULT_OWNER_SETTINGS: OwnerSettings = {
  businessName: "Urban Delights",
  upiId: "kesarifoods@okhdfcbank",
  bankName: "HDFC Bank",
  accountHolderName: "Urban Delights",
  accountNumber: "",
  ifsc: "",
  scannerImageUrl: "",
  acceptUpi: true,
  acceptCash: true,
  acceptCardAtCounter: true,
  ownerPhone: "+91 98234 56789",
  settlementNote: "All UPI payments go directly to the owner's bank account.",
};

/** Build a UPI deep-link that pays the OWNER's UPI ID directly. */
export function buildUpiLink(settings: OwnerSettings, amount: number, note?: string): string {
  const params = new URLSearchParams({
    pa: settings.upiId.trim(),
    pn: settings.businessName.trim() || "Urban Delights",
    am: amount.toFixed(2),
    cu: "INR",
  });
  if (note) params.set("tn", note);
  return `upi://pay?${params.toString()}`;
}

export const RESTAURANT_INFO = {
  name: "Urban Delights",
  tagline: "Small-Town Warmth, Royal Saffron Traditions",
  address: "14 Mandir Marg, Near Clock Tower, Heritage Town",
  phone: "+91 98234 56789",
  email: "namaste@urbandelights.com",
  timing: "11:00 AM – 11:00 PM (Daily)",
  avgOrderTime: "18-25 mins",
  fssaiNumber: "10822003001842",
};

export const MENU_CATEGORIES = [
  { id: "all", label: "All Delights", icon: "UtensilsCrossed" },
  { id: "specials", label: "Urban Specials", icon: "Crown" },
  { id: "starters", label: "Starters & Chaat", icon: "Flame" },
  { id: "mains", label: "Royal Mains", icon: "Soup" },
  { id: "tiffin", label: "Tiffin & South", icon: "Coffee" },
  { id: "breads", label: "Tandoori Breads", icon: "Wheat" },
  { id: "desserts", label: "Mithai & Sweets", icon: "Sparkles" },
  { id: "beverages", label: "Coolers & Chai", icon: "GlassWater" },
] as const;

export const RESTAURANT_TABLES: RestaurantTable[] = [
  { id: 1, tableNumber: "T-01", section: "Heritage Verandah", capacity: 2, status: "available" },
  { id: 2, tableNumber: "T-02", section: "Heritage Verandah", capacity: 4, status: "occupied" },
  { id: 3, tableNumber: "T-03", section: "Indoor AC Courtyard", capacity: 4, status: "available" },
  { id: 4, tableNumber: "T-04", section: "Indoor AC Courtyard", capacity: 6, status: "available" },
  { id: 5, tableNumber: "T-05", section: "Royal Booth", capacity: 6, status: "occupied" },
  { id: 6, tableNumber: "T-06", section: "Royal Booth", capacity: 8, status: "available" },
  { id: 7, tableNumber: "T-07", section: "Garden Terrace", capacity: 4, status: "available" },
  { id: 8, tableNumber: "T-08", section: "Garden Terrace", capacity: 4, status: "reserved" },
  { id: 9, tableNumber: "T-09", section: "Indoor AC Courtyard", capacity: 2, status: "available" },
  { id: 10, tableNumber: "T-10", section: "Indoor AC Courtyard", capacity: 4, status: "available" },
  { id: 11, tableNumber: "T-11", section: "Heritage Verandah", capacity: 6, status: "available" },
  { id: 12, tableNumber: "T-12", section: "Royal Booth", capacity: 10, status: "available" },
];

export const MENU_ITEMS: MenuItem[] = [
  // Specials
  {
    id: "kf-special-1",
    name: "Royal Kesari Halwa",
    hindiName: "शाही केसरी हलवा",
    category: "specials",
    price: 180,
    description: "Our 70-year family recipe. Semolina slow-roasted in pure desi ghee, infused with Kashmiri saffron strands, fragrant green cardamom, toasted cashews and golden raisins.",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    isChefSpecial: true,
    isBestSeller: true,
    prepTimeMinutes: 10,
    calories: 340,
    tags: ["Signature", "Pure Ghee", "Festive"],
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
  {
    id: "kf-special-2",
    name: "Kesari Handi Dum Biryani",
    hindiName: "केसरी हांडी दम बिरयानी",
    category: "specials",
    price: 320,
    description: "Aged long-grain basmati rice layered with garden fresh vegetables, saffron milk, caramelized shallots, mint and sealed in an earthen clay pot for authentic slow dum aroma.",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 2,
    isChefSpecial: true,
    isBestSeller: true,
    prepTimeMinutes: 22,
    calories: 480,
    tags: ["Clay Pot", "Aromatic", "Served with Mirchi Salan & Raita"],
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
  {
    id: "kf-special-3",
    name: "Paneer Lababdar Kesari",
    hindiName: "पनीर लबाबदार केसरी",
    category: "specials",
    price: 310,
    description: "Char-grilled fresh cottage cheese batons tossed in a velvety cashew, ripe vine tomato, and saffron-cardamom gravy with melted butter curls.",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 2,
    isChefSpecial: true,
    isBestSeller: true,
    prepTimeMinutes: 18,
    calories: 420,
    tags: ["Creamy", "Cashew Rich"],
  },
  {
    id: "kf-special-4",
    name: "Ghee Roast Masala Dosa",
    hindiName: "घी रोस्ट मसाला डोसा",
    category: "specials",
    price: 195,
    description: "Crispy fermented crepe roasted golden with generous organic A2 ghee, stuffed with spiced potato mash, served with saffron coconut chutney and piping hot drumstick sambar.",
    image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 1,
    isChefSpecial: false,
    isBestSeller: true,
    prepTimeMinutes: 12,
    calories: 360,
    tags: ["Crispy", "A2 Ghee"],
  },

  // Starters & Chaat
  {
    id: "kf-starter-1",
    name: "Amritsari Paneer Tikka",
    hindiName: "अमृतसरी पनीर टिक्का",
    category: "starters",
    price: 260,
    description: "Creamy malai paneer cubes marinated in mustard oil, ajwain, pounded spices and hung yogurt, charred to smoky perfection in clay tandoor with bell peppers.",
    image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 2,
    prepTimeMinutes: 16,
    calories: 350,
    tags: ["Smoky Tandoor", "Gluten-Free"],
  },
  {
    id: "kf-starter-2",
    name: "Old-Town Samosa Chaat",
    hindiName: "समोसा चाट",
    category: "starters",
    price: 130,
    description: "Two crushed golden pastry samosas smothered with spiced pindi chole, whipped sweet yogurt, date-tamarind chutney, spicy green mint relish, and crispy sev.",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 2,
    isBestSeller: true,
    prepTimeMinutes: 8,
    calories: 310,
    tags: ["Street Favorite", "Tangy & Sweet"],
  },
  {
    id: "kf-starter-3",
    name: "Crispy Saffron Corn Seekh",
    hindiName: "केसरी कॉर्न सीख कबाब",
    category: "starters",
    price: 240,
    description: "Minced sweet corn, mashed potatoes, fresh mint and saffron strands skewered on tandoor rods, crisped with roasted gram flour and served with mint dip.",
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 15,
    calories: 280,
    tags: ["Tandoori", "Chef's Touch"],
  },
  {
    id: "kf-starter-4",
    name: "Kesari Dahi Bhalla Royale",
    hindiName: "केसरी दही भल्ला",
    category: "starters",
    price: 150,
    description: "Melt-in-mouth soft lentil dumplings soaked in chilled whipped yogurt, seasoned with roasted cumin, rock salt, pomegranate seeds, and saffron drops.",
    image: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 6,
    calories: 220,
    tags: ["Cooling", "Sweet & Savory"],
  },

  // Mains & Curries
  {
    id: "kf-main-1",
    name: "Dal Kesari Makhani",
    hindiName: "दाल केसरी मखनी",
    category: "mains",
    price: 240,
    description: "Black lentils slow-cooked overnight for 18 hours over glowing tandoor coals, enriched with churned white butter, vine tomatoes, and royal cream.",
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    isBestSeller: true,
    prepTimeMinutes: 10,
    calories: 390,
    tags: ["18-hr Slow Cooked", "Comfort Food"],
  },
  {
    id: "kf-main-2",
    name: "Kashmiri Shahi Dum Aloo",
    hindiName: "कश्मीरी शाही दम आलू",
    category: "mains",
    price: 230,
    description: "Baby potatoes pricked and fried golden, simmered in a fragrant fennel, dry ginger, and Kashmiri saffron yogurt sauce.",
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 2,
    prepTimeMinutes: 16,
    calories: 340,
    tags: ["Kashmiri Tradition", "Mild Heat"],
  },
  {
    id: "kf-main-3",
    name: "Malai Kofta Dilkush",
    hindiName: "मलाई कोफ्ता दिलकश",
    category: "mains",
    price: 280,
    description: "Delicate paneer and khoya dumplings stuffed with pistachios and saffron, bathed in an ultra-smooth velvety golden cashew sauce.",
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 18,
    calories: 460,
    tags: ["Royal Feast", "Rich & Sweet"],
  },
  {
    id: "kf-main-4",
    name: "Pindi Chole Masala",
    hindiName: "पिंडी छोले मसाला",
    category: "mains",
    price: 210,
    description: "Rustic dark chickpeas infused with tea leaves, anardana (pomegranate seed powder), roasted cumin, and pickled ginger juliennes.",
    image: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 3,
    prepTimeMinutes: 12,
    calories: 320,
    tags: ["Small-Town Classic", "Tangy Spice"],
  },

  // Tiffin & South
  {
    id: "kf-tiffin-1",
    name: "Ghee Podi Button Idlis (12 Pcs)",
    hindiName: "घी पोडी बटन इडली",
    category: "tiffin",
    price: 160,
    description: "Mini steamed rice cakes generously tossed in aromatic gun powder (karam podi) and sizzling desi cow ghee. Served with two chutneys.",
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 2,
    prepTimeMinutes: 10,
    calories: 260,
    tags: ["South Specialty", "Steamed"],
  },
  {
    id: "kf-tiffin-2",
    name: "Kesari Special Onion Uttapam",
    hindiName: "केसरी अनियन उत्तपम",
    category: "tiffin",
    price: 175,
    description: "Thick golden fermented pancake topped with sweet pink onions, green chilies, cilantro, and roasted cumin, griddled with pure ghee.",
    image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 2,
    prepTimeMinutes: 14,
    calories: 310,
    tags: ["Freshly Made"],
  },

  // Breads
  {
    id: "kf-bread-1",
    name: "Garlic Saffron Butter Naan",
    hindiName: "गार्लिक बटर नान",
    category: "breads",
    price: 65,
    description: "Clay-oven baked leavened flatbread brushed with garlic butter, saffron essence and chopped coriander.",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: false,
    spiceLevel: 1,
    prepTimeMinutes: 8,
    calories: 190,
  },
  {
    id: "kf-bread-2",
    name: "Laccha Paratha Pudina",
    hindiName: "पुदीना लच्छा परांठा",
    category: "breads",
    price: 60,
    description: "Multi-layered flaky whole wheat bread cooked in tandoor with roasted dried mint powder and ghee.",
    image: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 8,
    calories: 210,
  },
  {
    id: "kf-bread-3",
    name: "Tandoori Roti Basket (4 Pcs)",
    hindiName: "तंदूरी रोटी बास्केट",
    category: "breads",
    price: 90,
    description: "Assortment of plain & butter whole wheat rotis baked crisp in our traditional clay oven.",
    image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 6,
    calories: 240,
  },

  // Desserts
  {
    id: "kf-dessert-1",
    name: "Gulab Jamun with Saffron Rabdi",
    hindiName: "केसर रबड़ी गुलाब जामुन",
    category: "desserts",
    price: 140,
    description: "Warm golden khoya dumplings served over thick slow-reduced saffron condensed milk, sprinkled with silver leaf (chandi vark) and pistachios.",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    isChefSpecial: true,
    isBestSeller: true,
    prepTimeMinutes: 5,
    calories: 320,
    tags: ["Warm & Cold", "Sweet Tooth"],
  },
  {
    id: "kf-dessert-2",
    name: "Royal Matka Kulfi",
    hindiName: "शाही मटका कुल्फी",
    category: "desserts",
    price: 120,
    description: "Traditional slow-churned Indian ice cream set in clay cups with saffron, almond flakes, and pistachio slivers.",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 3,
    calories: 210,
    tags: ["Clay Pot", "Authentic"],
  },

  // Beverages
  {
    id: "kf-bev-1",
    name: "Kesari Badam Milk (Chilled/Hot)",
    hindiName: "केसर बादाम दूध",
    category: "beverages",
    price: 95,
    description: "Full cream milk simmered with stone-ground California almonds, genuine Kashmiri saffron, and green cardamom pods.",
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    isChefSpecial: true,
    isBestSeller: true,
    prepTimeMinutes: 5,
    calories: 180,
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
  {
    id: "kf-bev-2",
    name: "Heritage Saffron Masala Chai",
    hindiName: "केसर मसाला कुल्हड़ चाय",
    category: "beverages",
    price: 50,
    description: "Hand-pounded ginger, cloves, cinnamon and saffron boiled with Assam tea leaves, served piping hot in an authentic earthen clay kulhad.",
    image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    isBestSeller: true,
    prepTimeMinutes: 6,
    calories: 90,
    tags: ["Earthen Kulhad", "All-time Favorite"],
  },
  {
    id: "kf-bev-3",
    name: "Royal Mango Lassi",
    hindiName: "शाही मैंगो लस्सी",
    category: "beverages",
    price: 110,
    description: "Thick sweet yogurt blended with Alphonso mango pulp, saffron essence, and a dollop of fresh malai on top.",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
    isVeg: true,
    isJainAvailable: true,
    spiceLevel: 1,
    prepTimeMinutes: 5,
    calories: 240,
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-101",
    orderNumber: "UD-1041",
    orderType: "dine-in",
    tableNumber: "T-05",
    customerName: "Sharma Family",
    customerPhone: "9876543210",
    items: [
      {
        menuItemId: "kf-special-2",
        name: "Kesari Handi Dum Biryani",
        price: 320,
        quantity: 2,
        image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
        selectedOptions: ["Traditional Medium"],
      },
      {
        menuItemId: "kf-special-1",
        name: "Royal Kesari Halwa",
        price: 180,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
      },
      {
        menuItemId: "kf-bev-2",
        name: "Heritage Saffron Masala Chai",
        price: 50,
        quantity: 2,
        image: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80",
      },
    ],
    subtotal: 870,
    tax: 43.5,
    deliveryFee: 0,
    discount: 0,
    total: 913.5,
    status: "preparing",
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    estimatedMinutes: 20,
    paymentMethod: "UPI / QR",
    paymentStatus: "paid",
    notes: "Serve halwa after the main biryani course please.",
  },
  {
    id: "ord-102",
    orderNumber: "UD-1042",
    orderType: "dine-in",
    tableNumber: "T-02",
    customerName: "Rohan Verma",
    customerPhone: "9812345678",
    items: [
      {
        menuItemId: "kf-special-4",
        name: "Ghee Roast Masala Dosa",
        price: 195,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
      },
      {
        menuItemId: "kf-bev-1",
        name: "Kesari Badam Milk (Chilled/Hot)",
        price: 95,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
        selectedOptions: ["Chilled with Ice"],
      },
    ],
    subtotal: 290,
    tax: 14.5,
    deliveryFee: 0,
    discount: 0,
    total: 304.5,
    status: "ready",
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    estimatedMinutes: 15,
    paymentMethod: "UPI / QR",
    paymentStatus: "paid",
  },
  {
    id: "ord-103",
    orderNumber: "UD-1043",
    orderType: "delivery",
    customerName: "Ananya Patel",
    customerPhone: "9988776655",
    deliveryAddress: "Flat 302, Royal Residency, Main Market Road",
    items: [
      {
        menuItemId: "kf-main-1",
        name: "Dal Kesari Makhani",
        price: 240,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1546833998-877b37c2e5c6?auto=format&fit=crop&w=800&q=80",
      },
      {
        menuItemId: "kf-bread-1",
        name: "Garlic Saffron Butter Naan",
        price: 65,
        quantity: 3,
        image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
      },
      {
        menuItemId: "kf-dessert-1",
        name: "Gulab Jamun with Saffron Rabdi",
        price: 140,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
      },
    ],
    subtotal: 575,
    tax: 28.75,
    deliveryFee: 30,
    discount: 50,
    total: 583.75,
    status: "received",
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    estimatedMinutes: 30,
    paymentMethod: "UPI / QR",
    paymentStatus: "paid",
    notes: "Leave package with apartment security if no answer.",
  },
];
