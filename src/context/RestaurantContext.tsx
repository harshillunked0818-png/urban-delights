import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { MenuItem, Order, OrderItem, OrderStatus, OrderType, OwnerSettings, DEFAULT_OWNER_SETTINGS, MENU_ITEMS as STATIC_MENU_ITEMS } from "@/data/restaurantData";
import { api } from "@/lib/api";
import { toast } from "sonner";
import confetti from "canvas-confetti";

export interface WaiterCall {
  id: string;
  tableNumber: string;
  type: "water" | "bill" | "waiter" | "clean" | "custom";
  message?: string;
  timestamp: string;
  resolved: boolean;
}

interface RestaurantContextType {
  cart: OrderItem[];
  addToCart: (item: MenuItem, quantity?: number, selectedOptions?: string[], specialInstructions?: string) => void;
  removeFromCart: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, newQty: number) => void;
  clearCart: () => void;
  cartItemCount: number;
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  promoCode: string;
  applyPromoCode: (code: string) => boolean;
  removePromoCode: () => void;
  appliedDiscountPercent: number;

  // Ordering mode & table
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  selectedTable: string | null;
  setSelectedTable: (table: string | null) => void;

  // Orders (backed by Neon database via API)
  orders: Order[];
  ordersLoading: boolean;
  refreshOrders: () => Promise<void>;
  placeOrder: (customer: { name: string; phone: string; address?: string; notes?: string; paymentMethod?: "UPI / QR" | "Cash on Counter" | "Card" }) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  getOrderById: (orderId: string) => Order | undefined;
  fetchOrderById: (orderId: string) => Promise<Order | null>;
  activeOrder: Order | null;
  setActiveOrder: (order: Order | null) => void;

  // Waiter calls (backed by Neon database via API)
  waiterCalls: WaiterCall[];
  refreshWaiterCalls: () => Promise<void>;
  callWaiter: (tableNumber: string, type: WaiterCall["type"], message?: string) => Promise<void>;
  resolveWaiterCall: (callId: string) => Promise<void>;

  // Menu (backed by Neon database via API — edited in the Owner Console's
  // Menu Manager; falls back to the built-in list if the API is unreachable)
  menuItems: MenuItem[];
  menuLoading: boolean;
  refreshMenu: () => Promise<void>;
  /** Owner-only: every dish including hidden ones. */
  ownerMenuItems: MenuItem[];
  refreshOwnerMenu: () => Promise<void>;
  createMenuItem: (payload: Partial<MenuItem>) => Promise<MenuItem>;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => Promise<MenuItem>;
  deleteMenuItem: (id: string) => Promise<void>;

  // Owner infra: bank / UPI routing + payment verification (server-side)
  ownerSettings: OwnerSettings;
  updateOwnerSettings: (patch: Partial<OwnerSettings>) => Promise<void>;
  /** Customer-facing: records a payment claim (never sets `paid`). */
  claimOrderPayment: (orderId: string, paymentId: string) => Promise<Order>;
  /** Owner-only: confirms money received — the only path to `paid`. */
  markOrderPaid: (orderId: string, paymentId?: string) => Promise<void>;
  verifyOrderPayment: (orderId: string, verified: boolean) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  clearWaiterCall: (callId: string) => Promise<void>;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

const CART_STORAGE_KEY = "kesari_cart_v1";
const TABLE_STORAGE_KEY = "kesari_table_v1";
const ORDER_TYPE_STORAGE_KEY = "kesari_order_type_v1";
const ORDER_TOKENS_STORAGE_KEY = "kesari_order_tokens_v1";

/** Capability tokens for orders this device created, keyed by order id.
 *  Stored as { token, expiresAt } with a 30-day TTL matching the server;
 *  expired entries are pruned on load so old customers' tokens don't
 *  accumulate forever on shared devices. Legacy plain-string entries are
 *  migrated with a fresh 30-day window. */
interface StoredOrderToken { token: string; expiresAt: number }
const ORDER_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function loadOrderTokens(): Record<string, StoredOrderToken> {
  try {
    const saved = localStorage.getItem(ORDER_TOKENS_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved) as Record<string, unknown>;
    const now = Date.now();
    const out: Record<string, StoredOrderToken> = {};
    let dirty = false;
    for (const [id, v] of Object.entries(parsed)) {
      if (typeof v === "string" && v) {
        out[id] = { token: v, expiresAt: now + ORDER_TOKEN_TTL_MS };
        dirty = true;
      } else if (v && typeof v === "object" && typeof (v as any).token === "string") {
        const exp = Number((v as any).expiresAt) || now + ORDER_TOKEN_TTL_MS;
        if (exp > now) out[id] = { token: (v as any).token, expiresAt: exp };
        else dirty = true; // expired — prune
      } else {
        dirty = true;
      }
    }
    if (dirty) {
      try { localStorage.setItem(ORDER_TOKENS_STORAGE_KEY, JSON.stringify(out)); } catch { /* ignore */ }
    }
    return out;
  } catch {
    return {};
  }
}

function saveOrderToken(orderId: string, token: string) {
  try {
    const tokens = loadOrderTokens();
    tokens[orderId] = { token, expiresAt: Date.now() + ORDER_TOKEN_TTL_MS };
    localStorage.setItem(ORDER_TOKENS_STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // Storage unavailable — the in-memory activeOrder still carries the token.
  }
}

function removeOrderToken(orderId: string) {
  try {
    const tokens = loadOrderTokens();
    delete tokens[orderId];
    localStorage.setItem(ORDER_TOKENS_STORAGE_KEY, JSON.stringify(tokens));
  } catch { /* ignore */ }
}

function getOrderToken(orderId: string): string | undefined {
  return loadOrderTokens()[orderId]?.token;
}

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Cart state (device-local — fine, it's just the customer's basket)
  const [cart, setCart] = useState<OrderItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Table & Mode state
  const [orderType, setOrderType] = useState<OrderType>(() => {
    try {
      const saved = localStorage.getItem(ORDER_TYPE_STORAGE_KEY);
      return (saved as OrderType) || "dine-in";
    } catch {
      return "dine-in";
    }
  });

  const [selectedTable, setSelectedTableState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TABLE_STORAGE_KEY) || "T-04";
    } catch {
      return "T-04";
    }
  });

  const setSelectedTable = useCallback((table: string | null) => {
    setSelectedTableState(table);
    if (table) {
      localStorage.setItem(TABLE_STORAGE_KEY, table);
    } else {
      localStorage.removeItem(TABLE_STORAGE_KEY);
    }
  }, []);

  // Promo code
  const [promoCode, setPromoCode] = useState<string>("");
  const [appliedDiscountPercent, setAppliedDiscountPercent] = useState<number>(0);

  // Orders — loaded from the database (owner session required for the list)
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  // Waiter calls — loaded from the database (owner session required for the list)
  const [waiterCalls, setWaiterCalls] = useState<WaiterCall[]>([]);

  // Owner settings — public subset for customers, full record for the owner
  const [ownerSettings, setOwnerSettings] = useState<OwnerSettings>(DEFAULT_OWNER_SETTINGS);

  // Menu — public list (available dishes only) for customers; the owner list
  // additionally includes hidden dishes. Starts from the built-in list so
  // the menu renders instantly, then swaps in the database version.
  const [menuItems, setMenuItems] = useState<MenuItem[]>(STATIC_MENU_ITEMS);
  const [menuLoading, setMenuLoading] = useState(false);
  const [ownerMenuItems, setOwnerMenuItems] = useState<MenuItem[]>([]);

  const refreshOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const data = await api.get<Order[]>("/api/orders/list");
      setOrders(data);
    } catch {
      // Not signed in as owner — the list stays empty on customer devices.
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const refreshWaiterCalls = useCallback(async () => {
    try {
      const data = await api.get<WaiterCall[]>("/api/waiter-calls/list");
      setWaiterCalls(data);
    } catch {
      // Not signed in as owner.
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      // Owner session? Load the full record (incl. phone/account holder).
      // Falls back to the public subset for customers — the public endpoint
      // no longer returns owner PII.
      try {
        const full = await api.get<Partial<OwnerSettings>>("/api/owner/settings");
        setOwnerSettings((prev) => ({ ...prev, ...full }));
        return;
      } catch {
        // Not signed in as owner — use the public subset below.
      }
      const data = await api.get<Partial<OwnerSettings>>("/api/settings");
      setOwnerSettings((prev) => ({ ...prev, ...data }));
    } catch {
      // Keep defaults if the API is unreachable.
    }
  }, []);

  const refreshMenu = useCallback(async () => {
    setMenuLoading(true);
    try {
      const data = await api.get<MenuItem[]>("/api/menu");
      if (Array.isArray(data)) setMenuItems(data);
    } catch {
      // Keep the built-in list if the API is unreachable.
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const refreshOwnerMenu = useCallback(async () => {
    try {
      const data = await api.get<MenuItem[]>("/api/owner/menu");
      if (Array.isArray(data)) setOwnerMenuItems(data);
    } catch {
      // Not signed in as owner — the owner list stays empty.
    }
  }, []);

  const createMenuItem = async (payload: Partial<MenuItem>): Promise<MenuItem> => {
    const created = await api.post<MenuItem>("/api/owner/menu", payload);
    setOwnerMenuItems((prev) => [...prev, created]);
    if (created.status === "available" || !created.status) {
      setMenuItems((prev) => [...prev, created]);
    }
    toast.success(`"${created.name}" added to the menu`);
    return created;
  };

  const updateMenuItem = async (id: string, patch: Partial<MenuItem>): Promise<MenuItem> => {
    const updated = await api.patch<MenuItem>(`/api/owner/menu/${id}`, patch);
    setOwnerMenuItems((prev) => prev.map((m) => (m.id === id ? updated : m)));
    setMenuItems((prev) => {
      if (updated.status === "hidden") return prev.filter((m) => m.id !== id);
      const exists = prev.some((m) => m.id === id);
      return exists ? prev.map((m) => (m.id === id ? updated : m)) : [...prev, updated];
    });
    return updated;
  };

  const deleteMenuItem = async (id: string): Promise<void> => {
    await api.delete(`/api/owner/menu/${id}`);
    setOwnerMenuItems((prev) => prev.filter((m) => m.id !== id));
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
    toast.info("Dish permanently removed from the menu");
  };

  // Load public settings on mount; try owner lists too (succeeds only when signed in)
  useEffect(() => {
    refreshSettings();
    refreshOrders();
    refreshWaiterCalls();
    refreshMenu();
  }, [refreshSettings, refreshOrders, refreshWaiterCalls, refreshMenu]);

  // Poll for live updates while the owner console is open (orders list non-empty
  // or page is /owner). Cheap and reliable for a single-restaurant setup.
  const pollTimer = useRef<number | null>(null);
  useEffect(() => {
    const tick = () => {
      if (window.location.pathname.startsWith("/owner")) {
        refreshOrders();
        refreshWaiterCalls();
        refreshMenu();
      }
    };
    pollTimer.current = window.setInterval(tick, 8000);
    return () => {
      if (pollTimer.current) window.clearInterval(pollTimer.current);
    };
  }, [refreshOrders, refreshWaiterCalls, refreshMenu]);

  const updateOwnerSettings = async (patch: Partial<OwnerSettings>) => {
    try {
      const saved = await api.put<OwnerSettings>("/api/owner/settings", patch);
      setOwnerSettings((prev) => ({ ...prev, ...saved }));
      toast.success("Owner settings saved", {
        description: "Customer payments will now route to your updated bank / UPI details.",
      });
    } catch (e: any) {
      toast.error(e?.message || "Could not save settings. Are you signed in as owner?");
    }
  };

  // Customer claim: POST /pay only records `claimed` + the reference ID.
  // It can never set `paid` — the owner confirms in their bank first.
  // Requires the order's capability token (held by its creator).
  const claimOrderPayment = async (orderId: string, paymentId: string): Promise<Order> => {
    const token = activeOrder?.accessToken || getOrderToken(orderId);
    const updated = await api.post<Order>(`/api/orders/${orderId}/pay`, { paymentId, token });
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    if (activeOrder && activeOrder.id === orderId) setActiveOrder(updated);
    return updated;
  };

  // Owner-only: PATCH requires an owner session server-side, so this is the
  // sole way an order becomes `paid` (cash/card collected at the counter).
  const markOrderPaid = async (orderId: string, paymentId?: string) => {
    try {
      const updated = await api.patch<Order>(`/api/orders/${orderId}`, {
        paymentStatus: "paid",
        ...(paymentId ? { paymentId } : {}),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (activeOrder && activeOrder.id === orderId) setActiveOrder(updated);
    } catch (e: any) {
      toast.error(e?.message || "Could not confirm payment");
      throw e;
    }
  };

  const verifyOrderPayment = async (orderId: string, verified: boolean) => {
    try {
      const updated = await api.patch<Order>(`/api/orders/${orderId}`, {
        paymentVerifiedByOwner: verified,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      toast.success(verified ? "Payment verified in your bank ✓" : "Payment marked unverified");
    } catch (e: any) {
      toast.error(e?.message || "Could not update verification");
    }
  };

  const deleteOrder = async (orderId: string) => {
    try {
      await api.delete(`/api/orders/${orderId}`);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      toast.info("Order removed from dashboard");
    } catch (e: any) {
      toast.error(e?.message || "Could not delete order");
    }
  };

  const clearWaiterCall = async (callId: string) => {
    try {
      await api.delete(`/api/waiter-calls/${callId}`);
      setWaiterCalls((prev) => prev.filter((c) => c.id !== callId));
    } catch (e: any) {
      toast.error(e?.message || "Could not clear request");
    }
  };

  // Save cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error(e);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_TYPE_STORAGE_KEY, orderType);
    } catch (e) {
      console.error(e);
    }
  }, [orderType]);

  // Cart operations
  const addToCart = (
    item: MenuItem,
    quantity = 1,
    selectedOptions: string[] = [],
    specialInstructions?: string
  ) => {
    // Display price includes option surcharges (e.g. Family Tub +₹160) so the
    // cart preview matches what the server charges. The server recomputes
    // this from its own menu anyway — this value is never trusted.
    let extraPrice = 0;
    if (item.options) {
      for (const opt of item.options) {
        const chosen = selectedOptions.find((label) =>
          opt.choices.some((c) => c.label === label)
        );
        const match = opt.choices.find((c) => c.label === chosen);
        if (match) extraPrice += match.extraPrice;
      }
    }
    const unitPrice = item.price + extraPrice;

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (i) =>
          i.menuItemId === item.id &&
          JSON.stringify(i.selectedOptions || []) === JSON.stringify(selectedOptions)
      );

      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        if (specialInstructions) {
          updated[existingIndex].specialInstructions = specialInstructions;
        }
        return updated;
      } else {
        return [
          ...prev,
          {
            menuItemId: item.id,
            name: item.name,
            price: unitPrice,
            quantity,
            image: item.image,
            selectedOptions,
            specialInstructions,
          },
        ];
      }
    });

    toast.success(`Added ${item.name} to cart!`, {
      description: orderType === "dine-in" && selectedTable ? `For Table ${selectedTable}` : undefined,
    });
  };

  const removeFromCart = (menuItemId: string) => {
    setCart((prev) => prev.filter((i) => i.menuItemId !== menuItemId));
    toast.info("Item removed from cart");
  };

  const updateQuantity = (menuItemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(menuItemId);
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: newQty } : i))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartItemCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const tax = Number((subtotal * 0.05).toFixed(2)); // 5% GST
  const deliveryFee = orderType === "delivery" && subtotal > 0 ? (subtotal > 500 ? 0 : 35) : 0;
  const discount = Number(((subtotal * appliedDiscountPercent) / 100).toFixed(2));
  const total = Math.max(0, Number((subtotal + tax + deliveryFee - discount).toFixed(2)));

  const applyPromoCode = (code: string): boolean => {
    const clean = code.trim().toUpperCase();
    if (clean === "URBAN10") {
      setPromoCode(clean);
      setAppliedDiscountPercent(10);
      toast.success("Promo 'URBAN10' applied! 10% discount on food.");
      return true;
    } else if (clean === "FIRSTBITE") {
      setPromoCode(clean);
      setAppliedDiscountPercent(15);
      toast.success("Welcome offer 'FIRSTBITE' applied! 15% discount.");
      return true;
    } else {
      toast.error("Invalid coupon code. Try 'URBAN10' or 'FIRSTBITE'");
      return false;
    }
  };

  const removePromoCode = () => {
    setPromoCode("");
    setAppliedDiscountPercent(0);
    toast.info("Coupon removed");
  };

  const placeOrder = async (customer: {
    name: string;
    phone: string;
    address?: string;
    notes?: string;
    paymentMethod?: "UPI / QR" | "Cash on Counter" | "Card";
  }): Promise<Order> => {
    // SECURITY: send only item ids/quantities/options and the promo CODE.
    // The server recomputes every price and total from its own menu price
    // list (server/utils/pricing.ts) — client-computed subtotal/tax/total
    // are never sent, and would be ignored if they were.
    const created = await api.post<Order>("/api/orders", {
      orderType,
      tableNumber: orderType === "dine-in" ? selectedTable || "T-01" : undefined,
      customerName: customer.name || "Guest Patron",
      customerPhone: customer.phone || "9876500000",
      deliveryAddress: orderType === "delivery" ? customer.address : undefined,
      items: cart.map((i) => ({
        menuItemId: i.menuItemId,
        quantity: i.quantity,
        selectedOptions: i.selectedOptions,
        specialInstructions: i.specialInstructions,
      })),
      promoCode: promoCode || undefined,
      estimatedMinutes: orderType === "delivery" ? 35 : 18,
      notes: customer.notes,
      paymentMethod: customer.paymentMethod || "UPI / QR",
    });

    if (created.accessToken) saveOrderToken(created.id, created.accessToken);
    setActiveOrder(created);
    setOrders((prev) => [created, ...prev]);
    clearCart();

    // Fire joyful confetti for small-town hospitality delight
    try {
      confetti({
        particleCount: 75,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#E05A10", "#D97706", "#F59E0B", "#16A34A"],
      });
    } catch {
      // Safe fallback
    }

    return created;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const updated = await api.patch<Order>(`/api/orders/${orderId}`, { status });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (activeOrder && activeOrder.id === orderId) setActiveOrder(updated);
      if (status === "completed" || status === "cancelled") removeOrderToken(orderId);
      toast.success(`Order ${updated.orderNumber} marked as ${status.toUpperCase()}`);
    } catch (e: any) {
      toast.error(e?.message || "Could not update order status");
    }
  };

  const getOrderById = (orderId: string) => {
    return orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  };

  const fetchOrderById = async (orderId: string): Promise<Order | null> => {
    const cached = getOrderById(orderId) || (activeOrder?.id === orderId ? activeOrder : undefined);
    if (cached) return cached;
    try {
      // Attach this device's capability token (if it created the order) so
      // the server returns the full record; without it the server returns
      // only the stripped public view (status/items/total, no PII).
      // Token travels in a header, never the URL (logs/history).
      const token = getOrderToken(orderId);
      const fetched = await api.get<Order>(
        `/api/orders/${orderId}`,
        token ? { "x-order-token": token } : undefined,
      );
      // Prune the stored token once the order is finished — no reason to
      // keep a live credential for a completed/cancelled order on device.
      if (fetched.status === "completed" || fetched.status === "cancelled") {
        removeOrderToken(orderId);
      }
      setActiveOrder(fetched);
      return fetched;
    } catch {
      return null;
    }
  };

  const callWaiter = async (tableNumber: string, type: WaiterCall["type"], message?: string) => {
    const typeNames: Record<WaiterCall["type"], string> = {
      water: "Drinking water",
      bill: "Bill / Payment",
      waiter: "Table service",
      clean: "Table cleanup",
      custom: "Special request",
    };

    try {
      const created = await api.post<WaiterCall>("/api/waiter-calls", {
        tableNumber,
        type,
        message,
      });
      setWaiterCalls((prev) => [created, ...prev]);
      toast.success(`Assistance requested for Table ${tableNumber}!`, {
        description: `Staff notified for: ${typeNames[type] || "service"}. Someone will be right over.`,
      });
    } catch (e: any) {
      toast.error(e?.message || "Could not send request. Please ask staff nearby.");
    }
  };

  const resolveWaiterCall = async (callId: string) => {
    try {
      const updated = await api.patch<WaiterCall>(`/api/waiter-calls/${callId}`, { resolved: true });
      setWaiterCalls((prev) => prev.map((c) => (c.id === callId ? updated : c)));
      toast.success("Service request resolved");
    } catch (e: any) {
      toast.error(e?.message || "Could not resolve request");
    }
  };

  return (
    <RestaurantContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartItemCount,
        subtotal,
        tax,
        deliveryFee,
        discount,
        total,
        promoCode,
        applyPromoCode,
        removePromoCode,
        appliedDiscountPercent,
        orderType,
        setOrderType,
        selectedTable,
        setSelectedTable,
        orders,
        ordersLoading,
        refreshOrders,
        placeOrder,
        updateOrderStatus,
        getOrderById,
        fetchOrderById,
        activeOrder,
        setActiveOrder,
        waiterCalls,
        refreshWaiterCalls,
        callWaiter,
        resolveWaiterCall,
        menuItems,
        menuLoading,
        refreshMenu,
        ownerMenuItems,
        refreshOwnerMenu,
        createMenuItem,
        updateMenuItem,
        deleteMenuItem,
        ownerSettings,
        updateOwnerSettings,
        claimOrderPayment,
        markOrderPaid,
        verifyOrderPayment,
        deleteOrder,
        clearWaiterCall,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error("useRestaurant must be used within a RestaurantProvider");
  }
  return context;
};
