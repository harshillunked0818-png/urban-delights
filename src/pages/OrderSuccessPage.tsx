"use client";

import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useRestaurant } from "@/context/RestaurantContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  ArrowRight,
  Clock,
  Receipt,
  MapPin,
  Utensils,
  Bike,
  ShoppingBag,
  QrCode,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";

export const OrderSuccessPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { getOrderById, activeOrder, orders, fetchOrderById } = useRestaurant();
  const [order, setOrder] = useState<any>(null);

  useEffect(() => {
    // Fire celebration confetti
    try {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#E05A10", "#D97706", "#F59E0B", "#16A34A", "#FFFFFF"],
      });
    } catch {}

    let cancelled = false;
    (async () => {
      // Find the order (cache first, then the database)
      const foundOrder = getOrderById(orderId || "") || activeOrder;
      if (foundOrder) {
        if (!cancelled) setOrder(foundOrder);
        return;
      }
      const fallback = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
      if (fallback) {
        if (!cancelled) setOrder(fallback);
        return;
      }
      const fetched = await fetchOrderById(orderId || "");
      if (!cancelled) setOrder(fetched);
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId, getOrderById, activeOrder, orders, fetchOrderById]);

  if (!order) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] text-stone-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-kesari-100 flex items-center justify-center text-kesari-500 mb-4">
            <Clock className="w-6 h-6 animate-spin" />
          </div>
          <h2 className="font-serif text-xl font-bold text-kesari-900">Confirming Order...</h2>
          <p className="text-stone-600 text-sm">Please wait while we process your order.</p>
        </div>
      </div>
    );
  }

  const isDineIn = order.orderType === "dine-in";
  const isDelivery = order.orderType === "delivery";
  const isTakeaway = order.orderType === "takeaway";

  const modeIcons: Record<string, React.ElementType> = {
    "dine-in": Utensils,
    delivery: Bike,
    takeaway: ShoppingBag,
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900">
      {/* Success Header */}
      <section className="bg-gradient-to-r from-kesari-600 via-kesari-500 to-amber-600 text-white py-16 lg:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1585488373672-7b2a1e498963?auto=format&fit=crop&w=1080&q=70')] bg-cover bg-center opacity-20"></div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/30">
            <CheckCircle2 className="w-8 h-8 text-amber-400 mx-auto" />
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-extrabold mb-4">
            Order Confirmed!
          </h1>
          <p className="text-amber-100 text-lg max-w-xl mx-auto mb-8">
            Thank you for dining with Urban Delights. Your order has been received
            and our kitchen is preparing it with love.
          </p>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur border border-white/30 text-amber-100 text-sm font-medium">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Order Received
            </span>
            <span className="text-amber-200">•</span>
            <span>
              {order.orderNumber} • {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </span>
          </div>
        </div>
      </section>

      {/* Order Details */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Order Receipt Card */}
          <Card className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm">
            <CardHeader className="bg-kesari-50 border-b border-kesari-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-kesari-600" />
                <CardTitle className="font-serif text-lg text-kesari-900">
                  Order Receipt
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                    Order Number
                  </div>
                  <div className="font-mono font-bold text-stone-900">
                    {order.orderNumber}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                    Order Date
                  </div>
                  <div className="font-mono font-bold text-stone-900">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      weekday: "short",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                </div>
                {order.customerName && (
                  <div className="col-span-2">
                    <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                      Customer
                    </div>
                    <div className="font-medium text-stone-900">
                      {order.customerName}
                    </div>
                  </div>
                )}
                {order.customerPhone && (
                  <div className="col-span-2">
                    <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                      Phone
                    </div>
                    <div className="font-medium text-stone-900">
                      {order.customerPhone}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between py-3 border-b border-kesari-100">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-kesari-500" />
                  <span className="text-sm font-medium text-stone-900">
                    {isDineIn ? `Table ${order.tableNumber}` : isDelivery ? "Home Delivery" : "Counter Pickup"}
                  </span>
                </div>
                <Badge
                  variant={order.paymentStatus === "paid" ? "default" : "secondary"}
                  className={`text-xs ${order.paymentStatus === "claimed" ? "bg-amber-100 text-amber-800 border-amber-300" : ""}`}
                >
                  {order.paymentStatus === "claimed"
                    ? "Claimed — verifying"
                    : order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                </Badge>
              </div>

              <div className="space-y-3">
                {order.items.map((item: any, idx: number) => (
                  <div key={idx} className="flex gap-3 items-start">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-stone-100">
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
                        <span className="font-medium text-stone-900 text-sm">
                          {item.name}
                        </span>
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
              </div>

              <Separator className="my-4" />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-stone-600">Subtotal</span>
                  <span className="font-medium text-stone-900">
                    ₹{order.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-stone-600">GST (5%)</span>
                  <span className="font-medium text-stone-900">
                    ₹{order.tax.toFixed(2)}
                  </span>
                </div>
                {order.deliveryFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">Delivery Fee</span>
                    <span className="font-medium text-stone-900">
                      ₹{order.deliveryFee.toFixed(2)}
                    </span>
                  </div>
                )}
                {order.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">Discount</span>
                    <span className="font-medium text-green-600">
                      -₹{order.discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold border-t border-stone-100 pt-2">
                  <span className="text-stone-900">{order.paymentStatus === "paid" ? "Total Paid" : "Total"}</span>
                  <span className="text-kesari-700">
                    ₹{order.total.toFixed(2)}
                  </span>
                </div>
              </div>

              {order.notes && (
                <div className="pt-3 border-t border-kesari-100">
                  <div className="flex items-start gap-2 text-xs">
                    <span className="text-kesari-500">📝</span>
                    <span className="text-stone-600 italic">
                      {order.notes}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Status & Actions */}
          <Card className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm">
            <CardHeader className="bg-kesari-50 border-b border-kesari-100">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-kesari-600" />
                <CardTitle className="font-serif text-lg text-kesari-900">
                  Order Status
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-kesari-500 flex items-center justify-center text-white text-xs font-bold">
                      1
                    </div>
                    <div>
                      <div className="font-medium text-stone-900 text-sm">
                        Order Received
                      </div>
                      <div className="text-xs text-stone-500">
                        Kitchen has received your order
                      </div>
                    </div>
                  </div>
                  <Badge variant="default" className="text-xs">
                    Confirmed
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-white text-xs font-bold">
                      2
                    </div>
                    <div>
                      <div className="font-medium text-stone-900 text-sm">
                        Preparing
                      </div>
                      <div className="text-xs text-stone-500">
                        Freshly cooked in our tandoor
                      </div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    In Progress
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-white text-xs font-bold">
                      3
                    </div>
                    <div>
                      <div className="font-medium text-stone-900 text-sm">
                        Ready to Serve
                      </div>
                      <div className="text-xs text-stone-500">
                        {isDineIn ? "Serving to your table" : isDelivery ? "Out for delivery" : "Ready for pickup"}
                      </div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    Pending
                  </Badge>
                </div>
              </div>

              <div className="pt-4 border-t border-kesari-100">
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-medium text-stone-900">
                    Estimated Time
                  </span>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-lg">
                    {order.estimatedMinutes}
                  </div>
                  <span className="text-sm text-stone-500">mins</span>
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  onClick={() => navigate("/menu")}
                  className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold px-6 py-3 shadow-lg shadow-kesari-500/30 flex items-center justify-center gap-2"
                >
                  Order More <ArrowRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/")}
                  className="w-full border-stone-200 text-stone-600 hover:text-kesari-600 hover:border-kesari-300 rounded-xl font-semibold px-6 py-3"
                >
                  Back to Home
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Dine-in specific info */}
      {isDineIn && (
        <section className="py-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <Card className="border-amber-200 bg-amber-50 rounded-3xl overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <QrCode className="w-5 h-5 text-amber-600" />
                  <div>
                    <h3 className="font-serif font-bold text-amber-900 text-lg">
                      Need Anything at Your Table?
                    </h3>
                    <p className="text-amber-800 text-sm">
                      Your order is linked to Table {order.tableNumber}. Use the
                      table QR stand to call a waiter or request the bill.
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Link to={`/table/${order.tableNumber}`}>
                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl font-semibold">
                      Go to Table Page
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      )}
    </div>
  );
};

export default OrderSuccessPage;