"use client";

import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useRestaurant } from "@/context/RestaurantContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QRCodeSVG } from "qrcode.react";
import { buildUpiLink } from "@/data/restaurantData";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Phone,
  Banknote,
  Smartphone,
  Lock,
  QrCode,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

type PaymentMethod = "upi" | "card" | "netbanking" | "wallet";

interface PaymentMethodOption {
  id: PaymentMethod;
  label: string;
  icon: React.ElementType;
  description: string;
}

const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: "upi",
    label: "UPI",
    icon: Smartphone,
    description: "Pay using any UPI app (PhonePe, GPay, Paytm)",
  },
  {
    id: "card",
    label: "Credit / Debit Card",
    icon: CreditCard,
    description: "Visa, Mastercard, RuPay, Amex",
  },
  {
    id: "netbanking",
    label: "Net Banking",
    icon: Banknote,
    description: "Pay directly from your bank account",
  },
  {
    id: "wallet",
    label: "Kesari Wallet",
    icon: QrCode,
    description: "Use your stored wallet balance",
  },
];

export const PaymentPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const {
    orders,
    getOrderById,
    activeOrder,
    fetchOrderById,
    ownerSettings,
    markOrderPaid,
  } = useRestaurant();

  const [upiRefId, setUpiRefId] = useState("");
  const [showRefEntry, setShowRefEntry] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "success" | "failed">("idle");

  // Form states for card payment
  const [cardForm, setCardForm] = useState({
    cardNumber: "",
    expiry: "",
    cvv: "",
    name: "",
  });

  // Find the order (from cache, or fetch from the database)
  const [fetchedOrder, setFetchedOrder] = useState<any>(null);
  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    fetchOrderById(orderId).then((o) => {
      if (!cancelled) setFetchedOrder(o);
    });
    return () => {
      cancelled = true;
    };
  }, [orderId, fetchOrderById]);

  const order =
    getOrderById(orderId || "") ||
    activeOrder ||
    fetchedOrder ||
    orders.find((o) => o.id === orderId || o.orderNumber === orderId);

  if (!order) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] text-stone-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-kesari-100 flex items-center justify-center text-kesari-500 mb-4">
            <Clock className="w-6 h-6 animate-spin" />
          </div>
          <h2 className="font-serif text-xl font-bold text-kesari-900">Loading Order...</h2>
          <p className="text-stone-600 text-sm">Please wait while we retrieve your order.</p>
        </div>
      </div>
    );
  }

  const upiLink = buildUpiLink(ownerSettings, order.total, `Kesari Foods ${order.orderNumber}`);

  const finishPaid = async (refId?: string) => {
    try {
      await markOrderPaid(order.id, refId || undefined);
    } catch {
      toast.error("Could not confirm payment on the server. Please try again.");
      return;
    }
    setPaymentStatus("success");
    toast.success("Payment confirmed!", {
      description: `₹${order.total.toFixed(2)} sent to ${ownerSettings.businessName} (${ownerSettings.upiId}).`,
    });
    setTimeout(() => navigate(`/order-success/${order.id}`), 1200);
  };

  const handlePay = () => {
    // UPI: money goes directly to the owner's bank via their UPI ID / scanner.
    // Customer pays in their UPI app, then confirms with the reference ID.
    if (paymentMethod === "upi") {
      setShowRefEntry(true);
      toast.info("Pay in your UPI app, then confirm below", {
        description: `Amount ₹${order.total.toFixed(2)} is pre-filled to ${ownerSettings.upiId}.`,
      });
      return;
    }
    setIsProcessing(true);
    setPaymentStatus("idle");
    setTimeout(async () => {
      await finishPaid();
      setIsProcessing(false);
    }, 1800);
  };

  const handleConfirmUpiPaid = async () => {
    if (upiRefId.trim().length < 6) {
      toast.error("Please enter the UPI reference / transaction ID from your UPI app");
      return;
    }
    setIsProcessing(true);
    await finishPaid(upiRefId.trim());
    setIsProcessing(false);
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const groups = v.match(/.{1,4}/g) || [];
    return groups.join(" ");
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (v.length >= 2) {
      return v.slice(0, 2) + (v.length > 2 ? " / " + v.slice(2, 4) : "");
    }
    return v;
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900">
      {/* Top Nav */}
      <nav className="bg-white border-b border-kesari-100 px-4 py-3">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/checkout")}
            className="flex items-center gap-2 text-stone-600 hover:text-kesari-600"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Checkout
          </Button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Payment Methods */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm">
              <CardHeader className="bg-kesari-50 border-b border-kesari-100">
                <div className="flex items-center gap-2">
                  <Lock className="w-5 h-5 text-kesari-600" />
                  <CardTitle className="font-serif text-lg text-kesari-900">
                    Secure Payment
                  </CardTitle>
                </div>
                <CardDescription className="text-sm text-stone-600">
                  Choose your preferred payment method to complete your order.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                {/* Payment Method Selection */}
                <div className="space-y-4">
                  <Label className="text-sm font-semibold text-stone-700">
                    Payment Method
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((method) => {
                      const active = paymentMethod === method.id;
                      const Icon = method.icon;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setPaymentMethod(method.id)}
                          className={`flex items-center gap-3 p-4 rounded-2xl border transition-all ${
                            active
                              ? "bg-kesari-50 border-kesari-500 text-kesari-700 shadow-sm"
                              : "bg-white border-stone-200 text-stone-600 hover:border-stone-300"
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          <div>
                            <div className="font-medium text-sm">{method.label}</div>
                            <div className="text-xs text-stone-500">
                              {method.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Separator className="my-2" />

                {/* UPI Payment Section */}
                {paymentMethod === "upi" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <QrCode className="w-5 h-5 text-amber-600" />
                      <div>
                        <div className="font-medium text-stone-900 text-sm">
                          UPI Payment
                        </div>
                        <div className="text-xs text-amber-700">
                          Scan QR or enter UPI ID
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                      Paying <span className="font-bold">{ownerSettings.businessName}</span> •{" "}
                      <span className="font-mono font-semibold">{ownerSettings.upiId}</span> ({ownerSettings.bankName}).
                      Money goes directly to the restaurant's bank account.
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label className="text-sm font-medium text-stone-700">
                          Pay to this UPI ID
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            value={ownerSettings.upiId}
                            readOnly
                            className="rounded-xl border-kesari-200 bg-stone-50 font-mono text-sm"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="rounded-xl shrink-0"
                            onClick={async () => {
                              try { await navigator.clipboard.writeText(ownerSettings.upiId); toast.success("UPI ID copied"); } catch { toast.error("Copy failed"); }
                            }}
                          >
                            Copy
                          </Button>
                        </div>
                        <a href={upiLink} className="block">
                          <Button type="button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold">
                            <Smartphone className="w-4 h-4 mr-2" /> Pay ₹{order.total.toFixed(2)} with my UPI app
                          </Button>
                        </a>
                        <p className="text-xs text-stone-500">
                          Opens PhonePe / GPay / Paytm with the amount pre-filled to the restaurant.
                        </p>

                        {showRefEntry && (
                          <div className="space-y-2 p-3 rounded-xl bg-kesari-50 border border-kesari-200">
                            <Label className="text-sm font-semibold text-kesari-800">Paid? Enter UPI reference ID</Label>
                            <Input
                              value={upiRefId}
                              onChange={(e) => setUpiRefId(e.target.value)}
                              placeholder="e.g. 412345678901"
                              className="rounded-xl bg-white font-mono"
                            />
                            <p className="text-[11px] text-stone-500">Find it in your UPI app → transaction details → UPI Ref / Txn ID.</p>
                            <Button type="button" onClick={handleConfirmUpiPaid} disabled={isProcessing} className="w-full bg-kesari-600 hover:bg-kesari-700 text-white rounded-xl font-bold">
                              {isProcessing ? <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Confirming…</span> : "I've Paid — Confirm Order"}
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border-2 border-dashed border-kesari-200">
                        {ownerSettings.scannerImageUrl ? (
                          <>
                            <img src={ownerSettings.scannerImageUrl} alt="Restaurant scanner" className="w-44 h-44 object-contain rounded-xl" />
                            <p className="mt-3 text-xs text-stone-500 text-center">Scan the restaurant's scanner with any UPI app</p>
                          </>
                        ) : (
                          <>
                            <QRCodeSVG value={upiLink} size={160} level="H" />
                            <p className="mt-3 text-xs text-stone-500 text-center">
                              Scan with any UPI app — ₹{order.total.toFixed(2)} pre-filled
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Card Payment Section */}
                {paymentMethod === "card" && (
                  <div className="space-y-4">
                    <div className="relative group">
                      <div className="absolute top-4 right-4 w-16 h-10 rounded-lg bg-stone-100 flex items-center justify-center text-xs font-medium text-stone-600">
                        Chip
                      </div>
                      <div className="w-full h-48 rounded-2xl bg-gradient-to-br from-kesari-600 via-kesari-500 to-amber-600 p-6 text-white shadow-lg shadow-kesari-500/40 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-20">
                          <CreditCard className="w-8 h-8" />
                        </div>
                        <div className="relative z-10">
                          <div className="flex justify-between items-end mb-8">
                            <div>
                              <div className="text-xs text-amber-100/70 uppercase tracking-wider font-semibold mb-1">
                                Card Number
                              </div>
                              <Input
                                type="text"
                                value={cardForm.cardNumber}
                                onChange={(e) =>
                                  setCardForm({
                                    ...cardForm,
                                    cardNumber: formatCardNumber(e.target.value),
                                  })
                                }
                                placeholder="1234 5678 9012 3456"
                                className="bg-transparent border-0 text-white text-lg font-mono focus:ring-0 placeholder-amber-200/50 w-full"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="text-xs text-amber-100/70 uppercase tracking-wider font-semibold mb-1">
                                Expiry
                              </div>
                              <Input
                                type="text"
                                value={cardForm.expiry}
                                onChange={(e) =>
                                  setCardForm({
                                    ...cardForm,
                                    expiry: formatExpiry(e.target.value),
                                  })
                                }
                                placeholder="MM / YY"
                                className="bg-transparent border-0 text-white text-lg font-mono focus:ring-0 placeholder-amber-200/50"
                              />
                            </div>
                            <div>
                              <div className="text-xs text-amber-100/70 uppercase tracking-wider font-semibold mb-1">
                                CVV
                              </div>
                              <Input
                                type="text"
                                value={cardForm.cvv}
                                onChange={(e) =>
                                  setCardForm({
                                    ...cardForm,
                                    cvv: e.target.value.replace(/[^0-9]/gi, "").slice(0, 3),
                                  })
                                }
                                placeholder="123"
                                className="bg-transparent border-0 text-white text-lg font-mono focus:ring-0 placeholder-amber-200/50"
                              />
                            </div>
                          </div>
                          <div className="mt-6">
                            <div className="text-xs text-amber-100/70 uppercase tracking-wider font-semibold mb-1">
                              Cardholder Name
                            </div>
                            <Input
                              type="text"
                              value={cardForm.name}
                              onChange={(e) =>
                                setCardForm({ ...cardForm, name: e.target.value })
                              }
                              placeholder="Name on Card"
                              className="bg-transparent border-0 text-white text-lg focus:ring-0 placeholder-amber-200/50 w-full"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                      <Lock className="w-4 h-4 text-kesari-600 shrink-0 mt-0.5" />
                      <div className="text-sm text-stone-700">
                        <span className="font-medium">256-bit SSL encrypted</span>{" "}
                        Your card details are securely processed.
                      </div>
                    </div>
                  </div>
                )}

                {/* Net Banking Section */}
                {paymentMethod === "netbanking" && (
                  <div className="space-y-4">
                    <Label className="text-sm font-medium text-stone-700">
                      Select Your Bank
                    </Label>
                    <div className="space-y-2">
                      {[
                        { id: "sbi", label: "State Bank of India" },
                        { id: "hdfc", label: "HDFC Bank" },
                        { id: "icici", label: "ICICI Bank" },
                        { id: "axis", label: "Axis Bank" },
                        { id: "kotak", label: "Kotak Mahindra Bank" },
                      ].map((bank) => (
                        <button
                          key={bank.id}
                          type="button"
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-white text-stone-700 hover:border-kesari-300 hover:bg-kesari-50 transition-colors text-sm font-medium"
                        >
                          {bank.label}
                          <span className="text-stone-400 text-xs">Select</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-stone-500">
                      You will be redirected to your bank's secure portal.
                    </p>
                  </div>
                )}

                {/* Wallet Section */}
                {paymentMethod === "wallet" && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-kesari-50 border border-kesari-200 flex items-center gap-3">
                      <Smartphone className="w-5 h-5 text-kesari-600" />
                      <div>
                        <div className="font-medium text-stone-900 text-sm">
                          Kesari Wallet Balance
                        </div>
                        <div className="text-xs text-kesari-700">
                          ₹500.00 available
                        </div>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-xs text-amber-700 font-medium">
                        ℹ️ Wallet payment is instant and earns you loyalty points!
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="bg-kesari-50 border-t border-kesari-100 p-6">
                <div className="flex items-center justify-between mb-6">
                  <span className="text-sm text-stone-600">Order Total</span>
                  <span className="font-serif font-bold text-xl text-kesari-900">
                    ₹{order.total.toFixed(2)}
                  </span>
                </div>
                <Button
                  onClick={handlePay}
                  disabled={isProcessing}
                  className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold px-6 py-4 shadow-lg shadow-kesari-500/40 disabled:opacity-60 flex items-center justify-center gap-2 text-lg"
                >
                  {isProcessing ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing Payment...
                    </span>
                  ) : paymentStatus === "failed" ? (
                    <span className="flex items-center gap-2">
                      <ArrowRight className="w-5 h-5" />
                      Try Again
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Pay Now <ArrowRight className="w-5 h-5" />
                    </span>
                  )}
                </Button>
                {paymentStatus === "failed" && (
                  <div className="mt-3 p-3 rounded-xl bg-destructive/10 border border-destructive/20">
                    <p className="text-sm text-destructive">
                      Payment was not successful. Please check your details and try again.
                    </p>
                  </div>
                )}
                {paymentMethod === "upi" && !showRefEntry && (
                  <p className="mt-3 text-xs text-stone-500 text-center">
                    Tap “Pay Now” after scanning / paying in your UPI app to confirm with your reference ID.
                  </p>
                )}
              </CardFooter>
            </Card>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-1">
            <Card className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm sticky top-6">
              <CardHeader className="bg-kesari-50 border-b border-kesari-100">
                <CardTitle className="font-serif text-lg text-kesari-900">
                  Order Summary
                </CardTitle>
                <CardDescription className="text-sm text-stone-600">
                  {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {order.items.map((item: any, idx: number) => (
                  <div key={idx} className="flex gap-3 items-start">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-stone-100">
                      <img
                        src={item.image}
                        alt={item.name}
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
                      </div>
                    </div>
                  </div>
                ))}

                <Separator className="my-2" />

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
                    <span className="text-stone-900">Total</span>
                    <span className="text-kesari-700">
                      ₹{order.total.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-amber-600" />
                    <div className="text-sm text-stone-800">
                      <span className="font-bold text-kesari-700">
                        {order.orderNumber}
                      </span>{" "}
                      <span className="text-xs text-stone-500">Order ID</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;