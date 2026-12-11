import React, { createContext, useContext, useState, useEffect } from "react";
import { MenuItem, Order, OrderItem, OrderStatus, OrderType, INITIAL_ORDERS, OwnerSettings, DEFAULT_OWNER_SETTINGS } from "@/data/restaurantData";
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

  // Orders
  orders: Order[];
  placeOrder: (customer: { name: string; phone: string; address?: string; notes?: string; paymentMethod?: "UPI / QR" | "Cash on Counter" | "Card" }) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  getOrderById: (orderId: string) => Order | undefined;
  activeOrder: Order | null;
  setActiveOrder: (order: Order | null) => void;

  // Waiter calls
  waiterCalls: WaiterCall[];
  callWaiter: (tableNumber: string, type: WaiterCall["type"], message?: string) => void;
  resolveWaiterCall: (callId: string) => void;

  // Owner infra: bank / UPI routing + payment verification
  ownerSettings: OwnerSettings;
  updateOwnerSettings: (patch: Partial<OwnerSettings>) => void;
  markOrderPaid: (orderId: string, paymentId?: string) => void;
  verifyOrderPayment: (orderId: string, verified: boolean) => void;
  deleteOrder: (orderId: string) => void;
  clearWaiterCall: (callId: string) => void;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

const CART_STORAGE_KEY = "kesari_cart_v1";
const ORDERS_STORAGE_KEY = "kesari_orders_v1";
const TABLE_STORAGE_KEY = "kesari_table_v1";
const ORDER_TYPE_STORAGE_KEY = "kesari_order_type_v1";
const CALLS_STORAGE_KEY = "kesari_waiter_calls_v1";
const OWNER_SETTINGS_KEY = "kesari_owner_settings_v1";

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Cart state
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

  const setSelectedTable = (table: string | null) => {
    setSelectedTableState(table);
    if (table) {
      localStorage.setItem(TABLE_STORAGE_KEY, table);
    } else {
      localStorage.removeItem(TABLE_STORAGE_KEY);
    }
  };

  // Promo code
  const [promoCode, setPromoCode] = useState<string>("");
  const [appliedDiscountPercent, setAppliedDiscountPercent] = useState<number>(0);

  // Orders state
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  // Waiter calls
  const [waiterCalls, setWaiterCalls] = useState<WaiterCall[]>(() => {
    try {
      const saved = localStorage.getItem(CALLS_STORAGE_KEY);
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "call-1",
              tableNumber: "T-02",
              type: "water",
              message: "Extra chilled water requested",
              timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
              resolved: false,
            },
            {
              id: "call-2",
              tableNumber: "T-05",
              type: "bill",
              message: "Bill requested via UPI",
              timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
              resolved: false,
            },
          ];
    } catch {
      return [];
    }
  });

  // Owner settings (bank / UPI routing) — persisted on this device
  const [ownerSettings, setOwnerSettings] = useState<OwnerSettings>(() => {
    try {
      const saved = localStorage.getItem(OWNER_SETTINGS_KEY);
      if (!saved) return DEFAULT_OWNER_SETTINGS;
      const parsed = { ...DEFAULT_OWNER_SETTINGS, ...JSON.parse(saved) };
      // Migrate old installs that had no PIN lock: force the default PIN on.
      if (!parsed.ownerPin) parsed.ownerPin = DEFAULT_OWNER_SETTINGS.ownerPin;
      return parsed;
    } catch {
      return DEFAULT_OWNER_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(OWNER_SETTINGS_KEY, JSON.stringify(ownerSettings));
    } catch (e) {
      console.error(e);
    }
  }, [ownerSettings]);

  const updateOwnerSettings = (patch: Partial<OwnerSettings>) => {
    // Never allow saving an empty PIN — the console must always stay locked.
    if (patch.ownerPin !== undefined && !patch.ownerPin.trim()) {
      toast.error("Owner PIN cannot be empty. Set a PIN to keep the console locked.");
      return;
    }
    setOwnerSettings((prev) => ({ ...prev, ...patch }));
    toast.success("Owner settings saved", {
      description: "Customer payments will now route to your updated bank / UPI details.",
    });
  };

  const markOrderPaid = (orderId: string, paymentId?: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              paymentStatus: "paid" as const,
              paymentId: paymentId || o.paymentId,
              paidAt: new Date().toISOString(),
              paidToUpiId: ownerSettings.upiId,
            }
          : o
      )
    );
    if (activeOrder && activeOrder.id === orderId) {
      setActiveOrder((prev) =>
        prev ? { ...prev, paymentStatus: "paid" as const, paymentId: paymentId || prev.paymentId, paidAt: new Date().toISOString(), paidToUpiId: ownerSettings.upiId } : null
      );
    }
  };

  const verifyOrderPayment = (orderId: string, verified: boolean) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, paymentVerifiedByOwner: verified } : o))
    );
    toast.success(verified ? "Payment verified in your bank ✓" : "Payment marked unverified");
  };

  const deleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    toast.info("Order removed from dashboard");
  };

  const clearWaiterCall = (callId: string) => {
    setWaiterCalls((prev) => prev.filter((c) => c.id !== callId));
  };

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error(e);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (e) {
      console.error(e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_TYPE_STORAGE_KEY, orderType);
    } catch (e) {
      console.error(e);
    }
  }, [orderType]);

  useEffect(() => {
    try {
      localStorage.setItem(CALLS_STORAGE_KEY, JSON.stringify(waiterCalls));
    } catch (e) {
      console.error(e);
    }
  }, [waiterCalls]);

  // Cart operations
  const addToCart = (
    item: MenuItem,
    quantity = 1,
    selectedOptions: string[] = [],
    specialInstructions?: string
  ) => {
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
            price: item.price,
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
    if (clean === "KESARI10") {
      setPromoCode(clean);
      setAppliedDiscountPercent(10);
      toast.success("Promo 'KESARI10' applied! 10% discount on food.");
      return true;
    } else if (clean === "FIRSTBITE") {
      setPromoCode(clean);
      setAppliedDiscountPercent(15);
      toast.success("Welcome offer 'FIRSTBITE' applied! 15% discount.");
      return true;
    } else {
      toast.error("Invalid coupon code. Try 'KESARI10' or 'FIRSTBITE'");
      return false;
    }
  };

  const removePromoCode = () => {
    setPromoCode("");
    setAppliedDiscountPercent(0);
    toast.info("Coupon removed");
  };

  const placeOrder = (customer: {
    name: string;
    phone: string;
    address?: string;
    notes?: string;
    paymentMethod?: "UPI / QR" | "Cash on Counter" | "Card";
  }): Order => {
    const orderNumber = `KF-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      orderType,
      tableNumber: orderType === "dine-in" ? selectedTable || "T-01" : undefined,
      customerName: customer.name || "Guest Patron",
      customerPhone: customer.phone || "9876500000",
      deliveryAddress: orderType === "delivery" ? customer.address : undefined,
      items: [...cart],
      subtotal,
      tax,
      deliveryFee,
      discount,
      total,
      status: "received",
      createdAt: new Date().toISOString(),
      estimatedMinutes: orderType === "delivery" ? 35 : 18,
      notes: customer.notes,
      paymentMethod: customer.paymentMethod || "UPI / QR",
      // Cash/card-at-counter orders start as pending until the owner confirms receipt.
      // UPI orders are confirmed on the payment screen (customer taps "I've Paid").
      paymentStatus: "pending",
      paidToUpiId: ownerSettings.upiId,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setActiveOrder(newOrder);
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

    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    if (activeOrder && activeOrder.id === orderId) {
      setActiveOrder((prev) => (prev ? { ...prev, status } : null));
    }
    toast.success(`Order ${orderId} marked as ${status.toUpperCase()}`);
  };

  const getOrderById = (orderId: string) => {
    return orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  };

  const callWaiter = (tableNumber: string, type: WaiterCall["type"], message?: string) => {
    const newCall: WaiterCall = {
      id: `call-${Date.now()}`,
      tableNumber,
      type,
      message,
      timestamp: new Date().toISOString(),
      resolved: false,
    };
    setWaiterCalls((prev) => [newCall, ...prev]);

    const typeNames: Record<WaiterCall["type"], string> = {
      water: "Drinking water",
      bill: "Bill / Payment",
      waiter: "Table service",
      clean: "Table cleanup",
      custom: "Special request",
    };

    toast.success(`Assistance requested for Table ${tableNumber}!`, {
      description: `Staff notified for: ${typeNames[type] || "service"}. Someone will be right over.`,
    });
  };

  const resolveWaiterCall = (callId: string) => {
    setWaiterCalls((prev) =>
      prev.map((c) => (c.id === callId ? { ...c, resolved: true } : c))
    );
    toast.success("Service request resolved");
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
        placeOrder,
        updateOrderStatus,
        getOrderById,
        activeOrder,
        setActiveOrder,
        waiterCalls,
        callWaiter,
        resolveWaiterCall,
        ownerSettings,
        updateOwnerSettings,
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
