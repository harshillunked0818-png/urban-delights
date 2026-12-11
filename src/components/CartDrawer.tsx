"use client";

import React, { useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRestaurant } from "@/context/RestaurantContext";
import { Link, useNavigate } from "react-router-dom";
import {
  Trash2,
  Minus,
  Plus,
  ArrowLeft,
  CreditCard,
  MapPin,
  Phone,
  Utensils,
  Bike,
  ShoppingBag,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { OrderType } from "@/data/restaurantData";

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onOpenChange,
}) => {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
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
    placeOrder,
    cartItemCount,
  } = useRestaurant();
  const navigate = useNavigate();
  const [promoInput, setPromoInput] = useState("");

  const isEmpty = cart.length === 0;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="sm:max-w-[480px] bg-[#FFFDF9]">
        <DrawerHeader>
          <DrawerTitle className="font-serif text-2xl text-kesari-900">
            {isEmpty ? "Your Cart is Empty" : "Review Your Order"}
          </DrawerTitle>
          <DrawerDescription className="text-kesari-800/80 text-sm">
            {isEmpty
              ? "Add delicious dishes from our menu to get started."
              : `Review your ${orderType === "dine-in" ? "table order" : orderType === "delivery" ? "delivery order" : "takeaway order"} before checkout.`}
          </DrawerDescription>
        </DrawerHeader>

        <div className="p-4 overflow-y-auto custom-scrollbar pb-[max(1rem,env(safe-area-inset-bottom))]">
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-kesari-100 flex items-center justify-center text-kesari-500 mb-4">
                <ShoppingBag className="w-8 h-8 opacity-50" />
              </div>
              <h3 className="font-serif font-bold text-stone-900 text-lg mb-2">
                Nothing in your cart yet
              </h3>
              <p className="text-stone-500 text-sm max-w-xs mx-auto mb-6">
                Browse our menu and add your favorite Urban Delights dishes to
                place an order.
              </p>
              <Button
                onClick={() => {
                  onOpenChange(false);
                  navigate("/menu");
                }}
                className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-semibold px-6 py-3"
              >
                Browse Menu
              </Button>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {cart.map((item) => (
                  <div
                    key={item.menuItemId}
                    className="flex gap-3 bg-white border border-kesari-100 rounded-2xl p-3 shadow-sm"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-stone-100">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <h4 className="font-serif font-bold text-stone-900 text-sm leading-tight line-clamp-1">
                          {item.name}
                        </h4>
                        <span className="font-bold text-kesari-600 text-sm">
                          ₹{item.price}
                        </span>
                      </div>
                      {item.selectedOptions?.length && (
                        <div className="flex gap-1 mb-2">
                          {item.selectedOptions.map((opt, i) => (
                            <Badge
                              key={i}
                              variant="outline"
                              className="text-[10px] px-2 py-0.5 border-kesari-200 bg-kesari-50 text-kesari-700"
                            >
                              {opt}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {item.specialInstructions && (
                        <div className="text-[11px] text-stone-500 italic mb-2">
                          {item.specialInstructions}
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 border border-stone-200 rounded-xl p-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              updateQuantity(item.menuItemId, item.quantity - 1)
                            }
                            className="h-9 w-9 rounded-lg text-stone-600 hover:text-kesari-600 p-0"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="w-6 text-center font-bold text-sm text-stone-900">
                            {item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              updateQuantity(item.menuItemId, item.quantity + 1)
                            }
                            className="h-9 w-9 rounded-lg text-stone-600 hover:text-kesari-600 p-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFromCart(item.menuItemId)}
                          className="h-9 w-9 rounded-lg text-stone-400 hover:text-kesari-600 p-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              {/* Order Mode Selector */}
              <div className="space-y-2 mb-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                  Order Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: "dine-in", label: "Dine-In", icon: <Utensils className="w-4 h-4" /> },
                    { id: "takeaway", label: "Takeaway", icon: <ShoppingBag className="w-4 h-4" /> },
                    { id: "delivery", label: "Delivery", icon: <Bike className="w-4 h-4" /> },
                  ] as { id: OrderType; label: string; icon: React.ReactNode }[]).map((mode) => {
                    const active = orderType === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => {
                          setOrderType(mode.id);
                          if (mode.id === "dine-in" && !selectedTable) {
                            setSelectedTable("T-04");
                          }
                        }}
                        className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border text-xs font-medium transition-all ${
                          active
                            ? "bg-kesari-50 border-kesari-500 text-kesari-700 shadow-sm"
                            : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                        }`}
                      >
                        {mode.icon}
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {orderType === "dine-in" && selectedTable && (
                <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                  <div className="text-sm text-stone-800">
                    <span className="font-bold text-kesari-700">
                      Table {selectedTable}
                    </span>{" "}
                    <span className="text-xs text-stone-500">Dine-in order</span>
                  </div>
                </div>
              )}

              {orderType === "delivery" && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="text-sm text-stone-800">
                    <span className="font-bold text-emerald-700">Home Delivery</span>{" "}
                    <span className="text-xs text-stone-500">Free on orders ₹500+</span>
                  </div>
                </div>
              )}

              {/* Promo Code */}
              <div className="mb-4 space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-base md:text-sm text-stone-900 focus-visible:ring-2 focus-visible:ring-kesari-500 outline-none"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      if (promoInput.trim()) {
                        const success = applyPromoCode(promoInput);
                        if (success) setPromoInput("");
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white text-xs font-semibold"
                  >
                    Apply
                  </Button>
                </div>
                {promoCode && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-green-50 border border-green-100">
                    <span className="text-xs text-green-800 font-medium flex items-center gap-1">
                      {promoCode} applied - {appliedDiscountPercent}% off
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={removePromoCode}
                      className="p-1 text-green-600 hover:text-green-800"
                    >
                      <AlertCircle className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Order Summary */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-stone-600">Subtotal</span>
                  <span className="font-medium text-stone-900">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-stone-600">GST (5%)</span>
                  <span className="font-medium text-stone-900">₹{tax.toFixed(2)}</span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">Delivery Fee</span>
                    <span className="font-medium text-stone-900">₹{deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">Discount</span>
                    <span className="font-medium text-green-600">-₹{discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold border-t border-stone-100 pt-2">
                  <span className="text-stone-900">Total</span>
                  <span className="text-kesari-700">₹{total.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={() => {
                    onOpenChange(false);
                    navigate("/checkout");
                  }}
                  className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold px-6 py-3 shadow-lg shadow-kesari-500/30"
                >
                  Proceed to Checkout
                </Button>
                <Button
                  variant="outline"
                  onClick={clearCart}
                  className="w-full border-stone-200 text-stone-600 hover:text-kesari-600 hover:border-kesari-300 rounded-xl font-semibold px-6 py-3"
                >
                  Clear Cart
                </Button>
              </div>
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
};
