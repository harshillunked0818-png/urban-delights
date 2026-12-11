"use client";

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
  Phone,
  Banknote,
  CreditCard,
  Smartphone,
  Lock,
  QrCode,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

/**
 * Payment page — UPI only, claim-based.
 *
 * There is no in-app card/wallet processing (that previously faked success
 * after a timeout and marked orders paid with no money moving). The customer
 * pays the restaurant directly via UPI, then submits the reference ID. That
 * only records a CLAIM (`claimed`) — the order becomes `paid` solely when
 * the owner verifies it in their bank / at the counter.
 */
export const PaymentPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const {
    orders,
    getOrderById,
    activeOrder,
    fetchOrderById,
    ownerSettings,
    claimOrderPayment,
  } = useRestaurant();

  const [upiRefId, setUpiRefId] = useState("");
  const [showRefEntry, setShowRefEntry] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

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

  const upiLink = buildUpiLink(ownerSettings, order.total, `Urban Delights ${order.orderNumber}`);
  const isPaid = order.paymentStatus === "paid";
  const isClaimed = order.paymentStatus === "claimed";
  const isPending = order.paymentStatus === "pending";
  const payAtCounter = order.paymentMethod === "Cash on Counter" || order.paymentMethod === "Card";

  const handleConfirmUpiPaid = async () => {
    if (upiRefId.trim().length < 6) {
      toast.error("Please enter the UPI reference / transaction ID from your UPI app");
      return;
    }
    setIsProcessing(true);
    try {
      await claimOrderPayment(order.id, upiRefId.trim());
    } catch {
      toast.error("Could not record your payment claim. Please try again.");
      setIsProcessing(false);
      return;
    }
    setIsProcessing(false);
    toast.success("Payment claim received!", {
      description: `We're verifying ₹${order.total.toFixed(2)} with ${ownerSettings.businessName}. Your order is confirmed once they verify it in their bank.`,
    });
    setTimeout(() => navigate(`/order-success/${order.id}`), 1200);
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
          {/* Left: Payment */}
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
                  Pay the restaurant directly via UPI — money goes straight to their bank account.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                {/* Already settled / claimed states */}
                {isPaid && (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-emerald-900 text-sm">Payment verified ✓</div>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        The restaurant has confirmed receipt of ₹{order.total.toFixed(2)} for this order.
                      </p>
                    </div>
                  </div>
                )}
                {isClaimed && (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200">
                    <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-amber-900 text-sm">Payment claimed — awaiting verification</div>
                      <p className="text-xs text-amber-700 mt-0.5">
                        We received your reference ID{order.paymentId ? <> (<span className="font-mono font-semibold">{order.paymentId}</span>)</> : ""}.
                        The restaurant will confirm it in their bank shortly — your order shows as paid once verified.
                      </p>
                    </div>
                  </div>
                )}

                {/* Pay at counter (cash / card chosen at checkout) */}
                {payAtCounter && isPending && (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-kesari-50 border border-kesari-200">
                    <Banknote className="w-5 h-5 text-kesari-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-kesari-900 text-sm">Pay at the counter</div>
                      <p className="text-xs text-kesari-700 mt-0.5">
                        You chose to pay by {order.paymentMethod === "Card" ? "card" : "cash"} at the counter.
                        Please pay ₹{order.total.toFixed(2)} when you collect your order — staff will mark it paid once received.
                        Prefer UPI? You can pay below instead.
                      </p>
                    </div>
                  </div>
                )}

                {/* UPI Payment Section */}
                {isPending && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <QrCode className="w-5 h-5 text-amber-600" />
                      <div>
                        <div className="font-medium text-stone-900 text-sm">UPI Payment</div>
                        <div className="text-xs text-amber-700">Scan QR or enter UPI ID</div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                      Paying <span className="font-bold">{ownerSettings.businessName}</span> •{" "}
                      <span className="font-mono font-semibold">{ownerSettings.upiId}</span> ({ownerSettings.bankName}).
                      Money goes directly to the restaurant's bank account.
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label className="text-sm font-medium text-stone-700">Pay to this UPI ID</Label>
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
                              inputMode="numeric"
                              className="rounded-xl bg-white font-mono text-base md:text-sm"
                            />
                            <p className="text-[11px] text-stone-500">Find it in your UPI app → transaction details → UPI Ref / Txn ID.</p>
                            <Button type="button" onClick={handleConfirmUpiPaid} disabled={isProcessing} className="w-full bg-kesari-600 hover:bg-kesari-700 text-white rounded-xl font-bold">
                              {isProcessing ? <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</span> : "I've Paid — Submit for Verification"}
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border-2 border-dashed border-kesari-200">
                        {ownerSettings.scannerImageUrl ? (
                          <>
                            <img src={ownerSettings.scannerImageUrl} alt="Restaurant scanner" loading="lazy" decoding="async" className="w-44 h-44 max-w-full object-contain rounded-xl" />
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

                {/* Cash / card at counter note */}
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                  <CreditCard className="w-4 h-4 text-kesari-600 shrink-0 mt-0.5" />
                  <div className="text-sm text-stone-700">
                    <span className="font-medium">Cash or card at the counter?</span>{" "}
                    Place your order and pay when you collect it — staff will mark it paid once received.
                  </div>
                </div>
              </CardContent>
              <CardFooter className="bg-kesari-50 border-t border-kesari-100 p-6">
                <div className="w-full">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-sm text-stone-600">Order Total</span>
                    <span className="font-serif font-bold text-xl text-kesari-900">
                      ₹{order.total.toFixed(2)}
                    </span>
                  </div>
                  {isPending && !showRefEntry && (
                    <>
                      <Button
                        onClick={() => {
                          setShowRefEntry(true);
                          toast.info("Pay in your UPI app, then confirm below", {
                            description: `Amount ₹${order.total.toFixed(2)} is pre-filled to ${ownerSettings.upiId}.`,
                          });
                        }}
                        className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold px-6 py-4 shadow-lg shadow-kesari-500/40 flex items-center justify-center gap-2 text-lg"
                      >
                        I've Paid — Confirm with Reference ID <ArrowRight className="w-5 h-5" />
                      </Button>
                      <p className="mt-3 text-xs text-stone-500 text-center">
                        Tap after paying in your UPI app to submit your reference ID for verification.
                      </p>
                    </>
                  )}
                  {(isClaimed || isPaid) && (
                    <Button
                      onClick={() => navigate(`/order-success/${order.id}`)}
                      className="w-full bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold px-6 py-4 shadow-lg shadow-kesari-500/40 flex items-center justify-center gap-2 text-lg"
                    >
                      <CheckCircle2 className="w-5 h-5" /> View Order Status
                    </Button>
                  )}
                </div>
              </CardFooter>
            </Card>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-1">
            <Card className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm sticky top-6">
              <CardHeader className="bg-kesari-50 border-b border-kesari-100">
                <CardTitle className="font-serif text-lg text-kesari-900">Order Summary</CardTitle>
                <CardDescription className="text-sm text-stone-600">
                  {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {order.items.map((item: any, idx: number) => (
                  <div key={idx} className="flex gap-3 items-start">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-stone-100">
                      <img src={item.image} alt={item.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-medium text-stone-900 text-sm">{item.name}</span>
                        <span className="font-bold text-kesari-600 text-sm">₹{item.price}</span>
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
                    <span className="font-medium text-stone-900">₹{order.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">GST (5%)</span>
                    <span className="font-medium text-stone-900">₹{order.tax.toFixed(2)}</span>
                  </div>
                  {order.deliveryFee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-600">Delivery Fee</span>
                      <span className="font-medium text-stone-900">₹{order.deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  {order.discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-600">Discount</span>
                      <span className="font-medium text-green-600">-₹{order.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold border-t border-stone-100 pt-2">
                    <span className="text-stone-900">Total</span>
                    <span className="text-kesari-700">₹{order.total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-amber-600" />
                    <div className="text-sm text-stone-800">
                      <span className="font-bold text-kesari-700">{order.orderNumber}</span>{" "}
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
