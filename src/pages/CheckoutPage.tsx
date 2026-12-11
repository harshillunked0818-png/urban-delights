"use client";

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRestaurant } from "@/context/RestaurantContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  MapPin,
  Phone,
  User,
  CreditCard,
  QrCode,
  Bike,
  Utensils,
  ShoppingBag,
  ArrowLeft,
  ArrowRight,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import type { OrderType } from "@/data/restaurantData";

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    cart,
    cartItemCount,
    subtotal,
    tax,
    deliveryFee,
    discount,
    total,
    orderType,
    setOrderType,
    selectedTable,
    setSelectedTable,
    placeOrder,
    promoCode,
    appliedDiscountPercent,
    ownerSettings,
  } = useRestaurant();

  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    notes: "",
    paymentMethod: "UPI / QR" as "UPI / QR" | "Cash on Counter" | "Card",
  });
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const isEmpty = cart.length === 0;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customerName.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!formData.customerPhone.trim()) {
      toast.error("Please enter your phone number");
      return;
    }
    if (orderType === "delivery" && !formData.deliveryAddress.trim()) {
      toast.error("Please enter your delivery address");
      return;
    }

    setIsPlacingOrder(true);

    try {
      const order = await placeOrder({
        name: formData.customerName,
        phone: formData.customerPhone,
        address: formData.deliveryAddress || undefined,
        notes: formData.notes || undefined,
        paymentMethod: formData.paymentMethod,
      });
      navigate(`/payment/${order.id}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not place your order. Please try again.");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (isEmpty) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] text-stone-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-kesari-100 flex items-center justify-center text-kesari-500 mb-6">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-kesari-900 mb-2">
            Your Cart is Empty
          </h2>
          <p className="text-stone-600 mb-6">
            Add some delicious dishes before checking out.
          </p>
          <Button
            onClick={() => navigate("/menu")}
            className="bg-kesari-500 hover:bg-kesari-600 text-white px-6 py-3 rounded-xl font-semibold"
          >
            Browse Menu
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900">
      <nav className="bg-white border-b border-kesari-100 px-4 py-3">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/menu?drawer=cart")}
            className="flex items-center gap-2 text-stone-600 hover:text-kesari-600"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Cart
          </Button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-kesari-100 rounded-3xl overflow-hidden">
              <CardHeader className="bg-kesari-50 border-b border-kesari-100">
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-kesari-600" />
                  <CardTitle className="font-serif text-lg text-kesari-900">
                    Your Details
                  </CardTitle>
                </div>
                <CardDescription className="text-sm text-stone-600">
                  Tell us who's ordering so we can prepare your meal.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <form onSubmit={handlePlaceOrder} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customerName" className="text-sm font-medium text-stone-700">
                        Full Name
                      </Label>
                      <Input
                        id="customerName"
                        value={formData.customerName}
                        onChange={(e) =>
                          setFormData({ ...formData, customerName: e.target.value })
                        }
                        placeholder="e.g. Rohan Sharma"
                        className="rounded-xl border-kesari-200 focus-visible:ring-kesari-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customerPhone" className="text-sm font-medium text-stone-700">
                        Phone Number
                      </Label>
                      <Input
                        id="customerPhone"
                        type="tel"
                        value={formData.customerPhone}
                        onChange={(e) =>
                          setFormData({ ...formData, customerPhone: e.target.value })
                        }
                        placeholder="+91 98765 43210"
                        className="rounded-xl border-kesari-200 focus-visible:ring-kesari-500"
                      />
                    </div>
                  </div>

                  {orderType === "delivery" && (
                    <div className="space-y-2">
                      <Label htmlFor="deliveryAddress" className="text-sm font-medium text-stone-700">
                        Delivery Address
                      </Label>
                      <Input
                        id="deliveryAddress"
                        value={formData.deliveryAddress}
                        onChange={(e) =>
                          setFormData({ ...formData, deliveryAddress: e.target.value })
                        }
                        placeholder="Flat, Building, Street, Area, City"
                        className="rounded-xl border-kesari-200 focus-visible:ring-kesari-500"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="notes" className="text-sm font-medium text-stone-700">
                      Special Instructions (Optional)
                    </Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({ ...formData, notes: e.target.value })
                      }
                      placeholder="e.g. Extra chutney, mild spice, leave at door..."
                      className="rounded-xl border-kesari-200 focus-visible:ring-kesari-500 min-h-[5rem]"
                      rows={3}
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-kesari-100">
                    <Label className="text-sm font-medium text-stone-700">
                      Payment Method
                    </Label>
                    <div className="grid grid-cols-3 gap-3">
                      {([
                        ...(ownerSettings.acceptUpi ? [{ id: "UPI / QR" as const, label: "UPI / QR", icon: <QrCode className="w-4 h-4" /> }] : []),
                        ...(ownerSettings.acceptCash ? [{ id: "Cash on Counter" as const, label: "Cash", icon: <CreditCard className="w-4 h-4" /> }] : []),
                        ...(ownerSettings.acceptCardAtCounter ? [{ id: "Card" as const, label: "Card", icon: <CreditCard className="w-4 h-4" /> }] : []),
                      ] as { id: "UPI / QR" | "Cash on Counter" | "Card"; label: string; icon: React.ReactNode }[]).map((method) => {
                        const active = formData.paymentMethod === method.id;
                        return (
                          <button
                            key={method.id}
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, paymentMethod: method.id })
                            }
                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                              active
                                ? "bg-kesari-50 border-kesari-500 text-kesari-700 shadow-sm"
                                : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                            }`}
                          >
                            {method.icon}
                            <span className="text-xs font-medium">{method.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {formData.paymentMethod === "UPI / QR" && (
                      <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
                        UPI payments go directly to <span className="font-semibold">{ownerSettings.businessName}</span> (
                        <span className="font-mono">{ownerSettings.upiId}</span>) — {ownerSettings.bankName}.
                      </p>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="border-kesari-100 rounded-3xl overflow-hidden">
              <CardHeader className="bg-kesari-50 border-b border-kesari-100">
                <div className="flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-kesari-600" />
                  <CardTitle className="font-serif text-lg text-kesari-900">
                    Dining Mode
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {([
                    {
                      id: "dine-in",
                      label: "Dine-In",
                      icon: <Utensils className="w-4 h-4" />,
                      desc: "Order to your table",
                    },
                    {
                      id: "takeaway",
                      label: "Takeaway",
                      icon: <ShoppingBag className="w-4 h-4" />,
                      desc: "Pick up at counter",
                    },
                    {
                      id: "delivery",
                      label: "Delivery",
                      icon: <Bike className="w-4 h-4" />,
                      desc: "Home delivery",
                    },
                  ] as { id: OrderType; label: string; icon: React.ReactNode; desc: string }[]).map((mode) => {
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
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                          active
                            ? "bg-kesari-50 border-kesari-500 text-kesari-700 shadow-sm"
                            : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                        }`}
                      >
                        {mode.icon}
                        <span className="text-xs font-medium">{mode.label}</span>
                        <span className="text-[10px] text-stone-400">{mode.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {orderType === "dine-in" && selectedTable && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-kesari-700 uppercase tracking-wider">
                        Table {selectedTable}
                      </div>
                      <div className="text-xs text-stone-500">Dine-in order</div>
                    </div>
                  </div>
                )}

                {orderType === "delivery" && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                    <Bike className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                        Home Delivery
                      </div>
                      <div className="text-xs text-stone-500">
                        Free on orders ₹500+
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm sticky top-6">
              <CardHeader className="bg-kesari-50 border-b border-kesari-100">
                <CardTitle className="font-serif text-lg text-kesari-900">
                  Order Summary
                </CardTitle>
                <CardDescription className="text-sm text-stone-600">
                  {cartItemCount} item{cartItemCount !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {cart.map((item) => (
                  <div key={item.menuItemId} className="flex gap-3 items-start">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-stone-100">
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
                      <div className="flex items-center gap-1 text-xs text-stone-500">
                        <span>x{item.quantity}</span>
                        {item.selectedOptions?.length && (
                          <span className="text-kesari-600 font-medium">
                            • {item.selectedOptions.join(", ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                <Separator className="my-2" />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">Subtotal</span>
                    <span className="font-medium text-stone-900">
                      ₹{subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">GST (5%)</span>
                    <span className="font-medium text-stone-900">
                      ₹{tax.toFixed(2)}
                    </span>
                  </div>
                  {deliveryFee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-600">Delivery Fee</span>
                      <span className="font-medium text-stone-900">
                        ₹{deliveryFee.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-600">
                        Discount ({promoCode} - {appliedDiscountPercent}%)
                      </span>
                      <span className="font-medium text-green-600">
                        -₹{discount.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold border-t border-stone-100 pt-2">
                    <span className="text-stone-900">Total</span>
                    <span className="text-kesari-700">
                      ₹{total.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  <Button
                    onClick={handlePlaceOrder}
                    disabled={isPlacingOrder}
                    className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold px-6 py-3 shadow-lg shadow-kesari-500/40 disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {isPlacingOrder ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        Placing Order...
                      </>
                    ) : (
                      <>
                        Place Order <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/menu?drawer=cart")}
                    className="w-full border-stone-200 text-stone-600 hover:text-kesari-600 hover:border-kesari-300 rounded-xl font-semibold px-6 py-3"
                  >
                    Edit Order
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;