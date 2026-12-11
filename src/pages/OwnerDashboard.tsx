"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useRestaurant } from "@/context/RestaurantContext";
import { RESTAURANT_TABLES, buildUpiLink, type Order, type OrderStatus } from "@/data/restaurantData";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Bell,
  BellRing,
  Bike,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  IndianRupee,
  Lock,
  Phone,
  Printer,
  QrCode,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  Utensils,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { authClient, useAuthSession } from "@/lib/auth-client";
import { OwnerQrStands } from "@/components/OwnerQrStands";
import { OwnerMenuManager } from "@/components/OwnerMenuManager";

/* ---------------- helpers ---------------- */

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

const STATUS_FLOW: Record<string, { next?: OrderStatus; label?: string }> = {
  received: { next: "preparing", label: "Start Preparing" },
  preparing: { next: "ready", label: "Mark Ready" },
  ready: { next: "served", label: "Mark Served / Hand Over" },
  served: { next: "completed", label: "Complete Order" },
  completed: {},
  cancelled: {},
};

const STATUS_STYLE: Record<string, string> = {
  received: "bg-amber-100 text-amber-800 border-amber-200",
  preparing: "bg-orange-100 text-orange-800 border-orange-200",
  ready: "bg-emerald-100 text-emerald-800 border-emerald-200",
  served: "bg-sky-100 text-sky-800 border-sky-200",
  completed: "bg-stone-100 text-stone-600 border-stone-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const CALL_META: Record<string, { label: string; icon: React.ElementType; cls: string }> = {
  water: { label: "Drinking Water", icon: Bell, cls: "bg-sky-100 text-sky-700" },
  bill: { label: "Bill / Payment", icon: Receipt, cls: "bg-emerald-100 text-emerald-700" },
  waiter: { label: "Table Service", icon: Utensils, cls: "bg-kesari-100 text-kesari-700" },
  clean: { label: "Table Cleanup", icon: CheckCircle2, cls: "bg-violet-100 text-violet-700" },
  custom: { label: "Special Request", icon: BellRing, cls: "bg-amber-100 text-amber-700" },
};

/* ---------------- page ---------------- */

export const OwnerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    orders,
    ordersLoading,
    refreshOrders,
    refreshWaiterCalls,
    updateOrderStatus,
    waiterCalls,
    resolveWaiterCall,
    clearWaiterCall,
    ownerSettings,
    updateOwnerSettings,
    markOrderPaid,
    verifyOrderPayment,
    deleteOrder,
  } = useRestaurant();

  // Access is fully open: anyone can sign up and use the Owner Console
  // (all caps removed at the owner's request). The console loads for every
  // visitor; signing in is optional and only personalizes the header.
  const { data: session } = useAuthSession();
  const isSignedIn = true;
  const isUnauthorized = false;

  const [tab, setTab] = useState("overview");
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [nowTick, setNowTick] = useState(Date.now());

  // Once signed in, load the full owner data (orders, calls, full settings)
  useEffect(() => {
    if (isSignedIn) {
      refreshOrders();
      refreshWaiterCalls();
    }
  }, [isSignedIn, refreshOrders, refreshWaiterCalls]);

  const lockNow = async () => {
    await authClient.signOut({ fetchOptions: { onSuccess: () => navigate("/") } });
    toast.info("Signed out of Owner Console");
  };
  const prevOpenCalls = useRef(0);

  // Settings draft
  const [draft, setDraft] = useState(ownerSettings);
  const [testAmount, setTestAmount] = useState("250");
  const scannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(ownerSettings);
  }, [ownerSettings]);

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const openCalls = useMemo(() => waiterCalls.filter((c) => !c.resolved), [waiterCalls]);
  const resolvedCalls = useMemo(() => waiterCalls.filter((c) => c.resolved), [waiterCalls]);

  // Beep when a new table service request arrives
  useEffect(() => {
    if (openCalls.length > prevOpenCalls.current && prevOpenCalls.current !== 0) {
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.08;
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } catch {
        /* audio blocked until user interacts — visual alert still shows */
      }
      toast.warning("New table service request!", {
        description: openCalls[0] ? `Table ${openCalls[0].tableNumber} is calling.` : undefined,
      });
    }
    prevOpenCalls.current = openCalls.length;
  }, [openCalls]);

  /* ---------- derived stats ---------- */
  const todayStr = new Date().toDateString();
  const isToday = (iso: string) => new Date(iso).toDateString() === todayStr;
  const activeOrders = orders.filter((o) => !["completed", "cancelled"].includes(o.status));
  const paidOrders = orders.filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled");
  const claimedOrders = orders.filter((o) => o.paymentStatus === "claimed" && o.status !== "cancelled");
  const pendingPayOrders = orders.filter((o) => o.paymentStatus === "pending" && o.status !== "cancelled");
  const revenueToday = orders.filter((o) => isToday(o.createdAt) && o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0);
  const revenueTotal = paidOrders.reduce((s, o) => s + o.total, 0);
  const upiCollected = paidOrders.filter((o) => o.paymentMethod === "UPI / QR").reduce((s, o) => s + o.total, 0);
  const pendingAmount = pendingPayOrders.reduce((s, o) => s + o.total, 0);
  const unverifiedPaid = paidOrders.filter((o) => !o.paymentVerifiedByOwner);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter !== "all" && o.status !== orderFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.tableNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderFilter, search]);

  /* ---------- Open access: no login gate ---------- */
  // The console renders for everyone. Signed-in users see their email in
  // the header; anonymous visitors can still browse and use it.

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy failed — please copy manually");
    }
  };

  const handleScannerUpload = (file: File | undefined) => {
    if (!file) return;
    // Client-side guard (server enforces the same limits): only
    // PNG/JPEG/WebP up to ~1.5 MB — this image is served to every customer.
    const MAX_SCANNER_BYTES = 1_500_000;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Please upload a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > MAX_SCANNER_BYTES) {
      toast.error("Scanner image is too large (max ~1.5 MB). Please compress it first.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateOwnerSettings({ scannerImageUrl: String(reader.result) });
      setDraft((d) => ({ ...d, scannerImageUrl: String(reader.result) }));
    };
    reader.readAsDataURL(file);
  };

  const testUpiLink = buildUpiLink(ownerSettings, Number(testAmount) || 0, "Urban Delights test payment");

  const renderOrderCard = (order: Order) => {
    const flow = STATUS_FLOW[order.status];
    const TypeIcon = order.orderType === "dine-in" ? Utensils : order.orderType === "delivery" ? Bike : ShoppingBag;
    return (
      <Card key={order.id} className="border-kesari-100 rounded-3xl overflow-hidden shadow-sm">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-kesari-900">{order.orderNumber}</span>
                <Badge className={`border ${STATUS_STYLE[order.status]}`}>{order.status.toUpperCase()}</Badge>
                <Badge
                  variant={order.paymentStatus === "paid" ? "default" : "secondary"}
                  className={`text-xs ${order.paymentStatus === "claimed" ? "bg-amber-100 text-amber-800 border-amber-300" : ""}`}
                >
                  {order.paymentStatus === "paid"
                    ? "PAID"
                    : order.paymentStatus === "claimed"
                      ? "CLAIMED — VERIFY IN BANK"
                      : "PAYMENT PENDING"}
                </Badge>
                {order.paymentStatus === "paid" && order.paymentVerifiedByOwner && (
                  <Badge className="bg-emerald-600 text-white text-xs"><ShieldCheck className="w-3 h-3 mr-1" />Verified in bank</Badge>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm text-stone-600 mt-1.5 flex-wrap">
                <TypeIcon className="w-4 h-4 text-kesari-500" />
                <span className="font-medium text-stone-800">{order.customerName}</span>
                {order.tableNumber && <span className="px-2 py-0.5 rounded-full bg-kesari-50 text-kesari-700 text-xs font-bold">Table {order.tableNumber}</span>}
                <span className="capitalize">{order.orderType}</span>
                <span className="text-stone-400">• {timeAgo(order.createdAt)}</span>
              </div>
              <a href={`tel:${order.customerPhone}`} className="inline-flex items-center gap-1 text-xs text-kesari-600 font-medium mt-1">
                <Phone className="w-3 h-3" /> {order.customerPhone}
              </a>
            </div>
            <div className="text-right">
              <div className="font-serif font-bold text-xl text-kesari-900">{inr(order.total)}</div>
              <div className="text-xs text-stone-500">{order.paymentMethod}</div>
            </div>
          </div>

          <div className="space-y-1.5 bg-stone-50 rounded-2xl p-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-stone-700">
                  <span className="font-bold text-kesari-600">{item.quantity} ×</span> {item.name}
                  {item.selectedOptions?.length ? <span className="text-stone-400 text-xs"> ({item.selectedOptions.join(", ")})</span> : null}
                </span>
                <span className="font-medium text-stone-800">{inr(item.price * item.quantity)}</span>
              </div>
            ))}
            {order.notes && <p className="text-xs text-amber-700 italic pt-1">📝 {order.notes}</p>}
            {order.deliveryAddress && <p className="text-xs text-stone-500 pt-1">📍 {order.deliveryAddress}</p>}
          </div>

          {(order.paymentId || order.paidToUpiId) && (
            <div className="text-xs text-stone-500 space-y-0.5">
              {order.paymentId && <div>Txn / Ref ID: <span className="font-mono font-semibold text-stone-700">{order.paymentId}</span></div>}
              {order.paidToUpiId && <div>Sent to your UPI: <span className="font-mono font-semibold text-stone-700">{order.paidToUpiId}</span></div>}
              {order.paidAt && <div>Paid at: {new Date(order.paidAt).toLocaleString("en-IN")}</div>}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {flow.next && (
              <Button size="sm" className="bg-kesari-600 hover:bg-kesari-700 text-white rounded-xl font-semibold" onClick={() => updateOrderStatus(order.id, flow.next!)}>
                <Check className="w-4 h-4 mr-1" /> {flow.label}
              </Button>
            )}
            {order.paymentStatus === "claimed" && order.status !== "cancelled" && (
              <Button size="sm" className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold" onClick={() => markOrderPaid(order.id)}>
                <ShieldCheck className="w-4 h-4 mr-1" /> Verify claim &amp; mark paid
              </Button>
            )}
            {order.paymentStatus === "pending" && order.status !== "cancelled" && (
              <Button size="sm" variant="outline" className="rounded-xl border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-semibold" onClick={() => markOrderPaid(order.id)}>
                <Wallet className="w-4 h-4 mr-1" /> Mark Paid (received)
              </Button>
            )}
            {order.paymentStatus === "paid" && (
              <Button size="sm" variant="outline" className="rounded-xl border-stone-200 font-semibold" onClick={() => verifyOrderPayment(order.id, !order.paymentVerifiedByOwner)}>
                <ShieldCheck className="w-4 h-4 mr-1" /> {order.paymentVerifiedByOwner ? "Verified ✓" : "Verify in my bank"}
              </Button>
            )}
            {!["completed", "cancelled"].includes(order.status) && (
              <Button size="sm" variant="ghost" className="rounded-xl text-red-600 hover:bg-red-50 font-semibold" onClick={() => updateOrderStatus(order.id, "cancelled")}>
                <XCircle className="w-4 h-4 mr-1" /> Cancel
              </Button>
            )}
            <Button size="sm" variant="ghost" className="rounded-xl text-stone-400 hover:text-red-600 ml-auto" onClick={() => deleteOrder(order.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const statCards = [
    { label: "Collected Today", value: inr(revenueToday), sub: `${orders.filter((o) => isToday(o.createdAt)).length} orders today`, icon: IndianRupee, cls: "bg-emerald-100 text-emerald-700" },
    { label: "Total Collected", value: inr(revenueTotal), sub: `${paidOrders.length} paid orders`, icon: Wallet, cls: "bg-kesari-100 text-kesari-700" },
    { label: "Pending Payment", value: inr(pendingAmount), sub: `${pendingPayOrders.length} orders to collect`, icon: Clock, cls: "bg-amber-100 text-amber-700" },
    { label: "Table Service", value: String(openCalls.length), sub: openCalls.length ? "tables waiting for you" : "all clear 🎉", icon: BellRing, cls: "bg-sky-100 text-sky-700" },
  ];

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-kesari-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="rounded-xl shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="min-w-0">
              <div className="font-serif font-bold text-kesari-900 leading-tight truncate">Owner Console</div>
              <div className="text-[11px] text-stone-500 truncate">Payments → {ownerSettings.bankName} • {ownerSettings.upiId}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> LIVE
            </span>
            {openCalls.length > 0 && (
              <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold animate-pulse" onClick={() => setTab("service")}>
                <BellRing className="w-4 h-4 mr-1" /> {openCalls.length} table{openCalls.length > 1 ? "s" : ""} calling
              </Button>
            )}
            <Button size="sm" variant="outline" className="rounded-xl border-kesari-200 text-kesari-700 font-semibold hidden md:flex" onClick={() => setTab("qr-stands")}>
              <Printer className="w-4 h-4 mr-1" /> QR Stands
            </Button>
            {session?.user ? (
              <Button size="sm" variant="outline" className="rounded-xl border-stone-200 text-stone-600 font-semibold" onClick={lockNow}>
                <Lock className="w-4 h-4 mr-1" /> Sign out
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="rounded-xl border-kesari-200 text-kesari-700 font-semibold" onClick={() => navigate("/auth/sign-in")}>
                <Lock className="w-4 h-4 mr-1" /> Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Tabs value={tab} onValueChange={setTab} className="space-y-6">
          <TabsList className="w-full sm:w-auto flex overflow-x-auto no-scrollbar rounded-2xl bg-kesari-50 border border-kesari-100 p-1 h-auto">
            <TabsTrigger value="overview" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">Overview</TabsTrigger>
            <TabsTrigger value="orders" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">
              Live Orders {activeOrders.length > 0 && <Badge className="ml-1.5 bg-kesari-600 text-white text-[10px]">{activeOrders.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="service" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">
              Table Service {openCalls.length > 0 && <Badge className="ml-1.5 bg-red-600 text-white text-[10px]">{openCalls.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="menu" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">Menu Manager</TabsTrigger>
            <TabsTrigger value="payments" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">Payments & Bank</TabsTrigger>
            <TabsTrigger value="qr-stands" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">Table QR Stands</TabsTrigger>
            <TabsTrigger value="settings" className="rounded-xl px-4 py-2 font-semibold whitespace-nowrap">UPI / Scanner Settings</TabsTrigger>
          </TabsList>

          {/* ---------- OVERVIEW ---------- */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {statCards.map((s) => (
                <Card key={s.label} className="border-kesari-100 rounded-3xl shadow-sm">
                  <CardContent className="p-4 sm:p-5">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${s.cls}`}>
                      <s.icon className="w-5 h-5" />
                    </div>
                    <div className="font-serif font-bold text-lg sm:text-2xl text-kesari-900 leading-tight">{s.value}</div>
                    <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide mt-1">{s.label}</div>
                    <div className="text-xs text-stone-400">{s.sub}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="border-kesari-100 rounded-3xl shadow-sm">
                <CardHeader>
                  <CardTitle className="font-serif text-kesari-900">Money Routing</CardTitle>
                  <CardDescription>Every UPI payment goes straight to your account — no middleman.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between items-center p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <span className="text-stone-600">Collected via UPI (to your bank)</span>
                    <span className="font-bold text-emerald-700">{inr(upiCollected)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-2xl bg-amber-50 border border-amber-100">
                    <span className="text-stone-600">Still to collect (cash / pending)</span>
                    <span className="font-bold text-amber-700">{inr(pendingAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-2xl bg-stone-50 border border-stone-100">
                    <span className="text-stone-600">Paid but not yet verified by you</span>
                    <span className="font-bold text-stone-800">{unverifiedPaid.length} orders</span>
                  </div>
                  <Separator />
                  <div className="space-y-1 text-stone-600">
                    <div className="flex justify-between"><span>Your UPI ID</span><span className="font-mono font-semibold text-stone-800">{ownerSettings.upiId}</span></div>
                    <div className="flex justify-between"><span>Bank</span><span className="font-semibold text-stone-800">{ownerSettings.bankName}{ownerSettings.accountNumber ? ` ••••${ownerSettings.accountNumber.slice(-4)}` : ""}</span></div>
                    <div className="flex justify-between"><span>Payee name in UPI apps</span><span className="font-semibold text-stone-800">{ownerSettings.businessName}</span></div>
                  </div>
                  <Button className="w-full bg-kesari-600 hover:bg-kesari-700 text-white rounded-xl font-bold" onClick={() => setTab("settings")}>
                    <Building2 className="w-4 h-4 mr-2" /> Change my bank / UPI / scanner
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-kesari-100 rounded-3xl shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="font-serif text-kesari-900">Tables Calling Now</CardTitle>
                    <CardDescription>Answer service requests from here.</CardDescription>
                  </div>
                  <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setTab("service")}>View all</Button>
                </CardHeader>
                <CardContent className="space-y-2">
                  {openCalls.length === 0 && (
                    <div className="text-center py-8 text-stone-400">
                      <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No tables are calling right now.</p>
                    </div>
                  )}
                  {openCalls.slice(0, 4).map((call) => {
                    const meta = CALL_META[call.type] || CALL_META.waiter;
                    const Icon = meta.icon;
                    return (
                      <div key={call.id} className="flex items-center gap-3 p-3 rounded-2xl border border-red-100 bg-red-50/60">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.cls}`}><Icon className="w-5 h-5" /></div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-stone-900 text-sm">Table {call.tableNumber} — {meta.label}</div>
                          <div className="text-xs text-stone-500 truncate">{call.message || "Waiting for staff"} • {timeAgo(call.timestamp)}</div>
                        </div>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shrink-0" onClick={() => resolveWaiterCall(call.id)}>
                          <Check className="w-4 h-4 mr-1" /> Done
                        </Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

            <Card className="border-kesari-100 rounded-3xl shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="font-serif text-kesari-900">Latest Orders</CardTitle>
                  <CardDescription>Newest first — tap Live Orders to manage the kitchen queue.</CardDescription>
                </div>
                <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setTab("orders")}>Open kitchen board</Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {orders.slice(0, 3).map(renderOrderCard)}
                {orders.length === 0 && <p className="text-sm text-stone-400 text-center py-6">No orders yet. Share your menu / table QR with customers.</p>}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---------- LIVE ORDERS ---------- */}
          <TabsContent value="orders" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order #, name, phone, table…" className="rounded-xl sm:max-w-xs" />
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
                {["all", "received", "preparing", "ready", "served", "completed", "cancelled"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setOrderFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${orderFilter === f ? "bg-kesari-600 text-white border-kesari-600" : "bg-white text-stone-600 border-stone-200 hover:border-kesari-300"}`}
                  >
                    {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid lg:grid-cols-2 gap-4 items-start">
              {filteredOrders.map(renderOrderCard)}
            </div>
            {filteredOrders.length === 0 && (
              <Card className="border-dashed border-kesari-200 rounded-3xl">
                <CardContent className="py-14 text-center text-stone-400">
                  <Receipt className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No orders match this filter.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ---------- TABLE SERVICE ---------- */}
          <TabsContent value="service" className="space-y-6">
            <div>
              <h3 className="font-serif font-bold text-lg text-kesari-900 mb-3 flex items-center gap-2">
                <BellRing className="w-5 h-5 text-red-500" /> Waiting for you ({openCalls.length})
              </h3>
              {openCalls.length === 0 ? (
                <Card className="border-emerald-100 bg-emerald-50/60 rounded-3xl">
                  <CardContent className="py-10 text-center">
                    <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                    <p className="font-semibold text-emerald-800">All tables are happy — no pending requests.</p>
                    <p className="text-sm text-emerald-600">When a guest taps “Call Waiter” on a table QR, it appears here instantly.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {openCalls.map((call) => {
                    const meta = CALL_META[call.type] || CALL_META.waiter;
                    const Icon = meta.icon;
                    return (
                      <Card key={call.id} className="border-red-200 rounded-3xl shadow-sm overflow-hidden">
                        <div className="bg-red-600 text-white px-5 py-3 flex items-center justify-between">
                          <span className="font-serif font-bold text-lg">Table {call.tableNumber}</span>
                          <span className="text-xs bg-white/20 px-2 py-1 rounded-full font-semibold">{timeAgo(call.timestamp)}</span>
                        </div>
                        <CardContent className="p-5 space-y-3">
                          <div className="flex items-center gap-2">
                            <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${meta.cls}`}><Icon className="w-5 h-5" /></span>
                            <span className="font-bold text-stone-900">{meta.label}</span>
                          </div>
                          {call.message && <p className="text-sm text-stone-600 bg-stone-50 rounded-xl p-3">“{call.message}”</p>}
                          <div className="flex gap-2">
                            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold" onClick={() => resolveWaiterCall(call.id)}>
                              <Check className="w-4 h-4 mr-1" /> Attended ✓
                            </Button>
                            <Button variant="outline" className="rounded-xl" onClick={() => clearWaiterCall(call.id)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-serif font-bold text-lg text-kesari-900 mb-3">All Tables</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {RESTAURANT_TABLES.map((t) => {
                  const active = orders.find((o) => o.orderType === "dine-in" && o.tableNumber === t.tableNumber && !["completed", "cancelled"].includes(o.status));
                  const calling = openCalls.find((c) => c.tableNumber === t.tableNumber);
                  return (
                    <Card key={t.id} className={`rounded-3xl border ${calling ? "border-red-300 bg-red-50/70" : active ? "border-kesari-200" : "border-stone-100"}`}>
                      <CardContent className="p-4 text-center space-y-1">
                        <div className="font-serif font-bold text-xl text-kesari-900">{t.tableNumber}</div>
                        <div className="text-[11px] text-stone-400">{t.section} • seats {t.capacity}</div>
                        {calling ? (
                          <Badge className="bg-red-600 text-white text-[10px] animate-pulse">CALLING — {CALL_META[calling.type]?.label}</Badge>
                        ) : active ? (
                          <Badge className="bg-kesari-100 text-kesari-700 border border-kesari-200 text-[10px]">{active.orderNumber} • {active.status}</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">Free</Badge>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {resolvedCalls.length > 0 && (
              <div>
                <h3 className="font-serif font-bold text-lg text-kesari-900 mb-3">Recently Attended</h3>
                <div className="space-y-2">
                  {resolvedCalls.slice(0, 8).map((call) => (
                    <div key={call.id} className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-stone-100 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="font-semibold">Table {call.tableNumber}</span>
                      <span className="text-stone-500">{CALL_META[call.type]?.label}</span>
                      <span className="text-stone-400 text-xs ml-auto">{timeAgo(call.timestamp)}</span>
                      <button onClick={() => clearWaiterCall(call.id)} className="text-stone-300 hover:text-red-500"><X className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ---------- PAYMENTS ---------- */}
          <TabsContent value="payments" className="space-y-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <Card className="border-emerald-100 rounded-3xl bg-emerald-50/60">
                <CardContent className="p-5">
                  <div className="text-xs font-bold uppercase tracking-wide text-emerald-600">In your bank via UPI</div>
                  <div className="font-serif font-bold text-2xl text-emerald-800 mt-1">{inr(upiCollected)}</div>
                  <div className="text-xs text-emerald-600 mt-1">Sent to {ownerSettings.upiId}</div>
                </CardContent>
              </Card>
              <Card className="border-amber-100 rounded-3xl bg-amber-50/60">
                <CardContent className="p-5">
                  <div className="text-xs font-bold uppercase tracking-wide text-amber-600">To collect</div>
                  <div className="font-serif font-bold text-2xl text-amber-800 mt-1">{inr(pendingAmount)}</div>
                  <div className="text-xs text-amber-600 mt-1">{pendingPayOrders.length} orders pending</div>
                </CardContent>
              </Card>
              <Card className="border-kesari-100 rounded-3xl">
                <CardContent className="p-5">
                  <div className="text-xs font-bold uppercase tracking-wide text-kesari-600">Settles to</div>
                  <div className="font-serif font-bold text-lg text-kesari-900 mt-1">{ownerSettings.bankName}</div>
                  <div className="text-xs text-stone-500 mt-1">{ownerSettings.accountHolderName}{ownerSettings.accountNumber ? ` • ••••${ownerSettings.accountNumber.slice(-4)}` : " • account no. not added yet"}</div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-kesari-100 rounded-3xl shadow-sm overflow-hidden">
              <CardHeader>
                <CardTitle className="font-serif text-kesari-900">Payment Ledger</CardTitle>
                <CardDescription>Match each row with your bank statement, then tap “Verify”.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {/* Mobile / small-tablet card view */}
                <div className="md:hidden divide-y divide-stone-100">
                  {orders.map((o) => (
                    <div key={o.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-kesari-900">{o.orderNumber}</div>
                          <div className="text-[11px] text-stone-400">{timeAgo(o.createdAt)}{o.tableNumber ? ` • ${o.tableNumber}` : ""}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-stone-900">{inr(o.total)}</div>
                          <div className="text-[11px] text-stone-500">{o.paymentMethod}</div>
                        </div>
                      </div>
                      <div className="text-sm text-stone-700">{o.customerName}</div>
                      <div className="flex flex-wrap items-center gap-2">
                        {o.paymentStatus === "paid" ? (
                          <Badge className="bg-emerald-600 text-white text-[10px]">PAID{o.paymentVerifiedByOwner ? " • VERIFIED" : ""}</Badge>
                        ) : o.paymentStatus === "claimed" ? (
                          <Badge className="bg-amber-500 text-white text-[10px]">CLAIMED — VERIFY</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">PENDING</Badge>
                        )}
                        {o.paymentId && <span className="font-mono text-[11px] text-stone-500 break-all">{o.paymentId}</span>}
                      </div>
                      {o.paidToUpiId && <div className="font-mono text-[11px] text-stone-500 break-all">→ {o.paidToUpiId}</div>}
                      <div className="pt-1">
                        {o.paymentStatus === "claimed" && o.status !== "cancelled" ? (
                          <Button size="sm" className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold" onClick={() => markOrderPaid(o.id)}>Verify &amp; Mark Paid</Button>
                        ) : o.paymentStatus === "pending" && o.status !== "cancelled" ? (
                          <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold" onClick={() => markOrderPaid(o.id)}>Mark Paid</Button>
                        ) : o.paymentStatus === "paid" ? (
                          <Button size="sm" variant="outline" className={`w-full rounded-lg text-xs font-bold ${o.paymentVerifiedByOwner ? "border-emerald-300 text-emerald-700 bg-emerald-50" : "border-stone-200"}`} onClick={() => verifyOrderPayment(o.id, !o.paymentVerifiedByOwner)}>
                            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> {o.paymentVerifiedByOwner ? "Verified" : "Verify"}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm min-w-[720px]">
                    <thead>
                      <tr className="bg-kesari-50 text-left text-xs uppercase tracking-wide text-stone-500">
                        <th className="px-5 py-3 font-semibold">Order</th>
                        <th className="px-3 py-3 font-semibold">Customer</th>
                        <th className="px-3 py-3 font-semibold">Method</th>
                        <th className="px-3 py-3 font-semibold">Amount</th>
                        <th className="px-3 py-3 font-semibold">Status</th>
                        <th className="px-3 py-3 font-semibold">Txn / Paid to</th>
                        <th className="px-5 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id} className="border-t border-stone-100 hover:bg-kesari-50/50">
                          <td className="px-5 py-3">
                            <div className="font-mono font-bold text-kesari-900">{o.orderNumber}</div>
                            <div className="text-[11px] text-stone-400">{timeAgo(o.createdAt)}{o.tableNumber ? ` • ${o.tableNumber}` : ""}</div>
                          </td>
                          <td className="px-3 py-3 text-stone-700">{o.customerName}</td>
                          <td className="px-3 py-3">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold">
                              {o.paymentMethod === "UPI / QR" ? <QrCode className="w-3.5 h-3.5 text-kesari-600" /> : o.paymentMethod === "Card" ? <CreditCard className="w-3.5 h-3.5 text-stone-500" /> : <Wallet className="w-3.5 h-3.5 text-stone-500" />}
                              {o.paymentMethod}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-bold text-stone-900">{inr(o.total)}</td>
                          <td className="px-3 py-3">
                            {o.paymentStatus === "paid" ? (
                              <Badge className="bg-emerald-600 text-white text-[10px]">PAID{o.paymentVerifiedByOwner ? " • VERIFIED" : ""}</Badge>
                            ) : o.paymentStatus === "claimed" ? (
                              <Badge className="bg-amber-500 text-white text-[10px]">CLAIMED — VERIFY</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px]">PENDING</Badge>
                            )}
                          </td>
                          <td className="px-3 py-3 text-xs text-stone-500">
                            {o.paymentId ? <span className="font-mono">{o.paymentId}</span> : "—"}
                            {o.paidToUpiId && <div className="font-mono text-[11px]">→ {o.paidToUpiId}</div>}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            {o.paymentStatus === "claimed" && o.status !== "cancelled" ? (
                              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold" onClick={() => markOrderPaid(o.id)}>Verify &amp; Mark Paid</Button>
                            ) : o.paymentStatus === "pending" && o.status !== "cancelled" ? (
                              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold" onClick={() => markOrderPaid(o.id)}>Mark Paid</Button>
                            ) : o.paymentStatus === "paid" ? (
                              <Button size="sm" variant="outline" className={`rounded-lg text-xs font-bold ${o.paymentVerifiedByOwner ? "border-emerald-300 text-emerald-700 bg-emerald-50" : "border-stone-200"}`} onClick={() => verifyOrderPayment(o.id, !o.paymentVerifiedByOwner)}>
                                <ShieldCheck className="w-3.5 h-3.5 mr-1" /> {o.paymentVerifiedByOwner ? "Verified" : "Verify"}
                              </Button>
                            ) : (
                              <span className="text-xs text-stone-300">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="md:hidden text-center text-[11px] text-stone-400 py-3 px-4">Swipe sideways on the table above to see all columns →</p>
                {orders.length === 0 && <p className="text-center text-stone-400 py-10 text-sm">No payments yet.</p>}
              </CardContent>
            </Card>

            <Card className="border-kesari-100 rounded-3xl bg-kesari-50/60">
              <CardContent className="p-5 text-sm text-stone-600 space-y-1.5">
                <p className="font-bold text-kesari-900 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> How the money reaches you</p>
                <p>1. Customer scans the QR / taps “Pay with UPI app” on the payment screen.</p>
                <p>2. The amount is pre-filled and addressed to <span className="font-mono font-semibold text-stone-800">{ownerSettings.upiId}</span> — it lands directly in your <span className="font-semibold">{ownerSettings.bankName}</span> account.</p>
                <p>3. Customer taps “I’ve Paid” and enters the UPI reference ID. The order shows here as <b>Claimed — verify in bank</b> (not paid yet).</p>
                <p>4. You match it in your bank app and tap <b>Verify claim &amp; mark paid</b>. Cash/card orders: tap <b>Mark Paid</b> after collecting payment at the counter.</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---------- MENU MANAGER ---------- */}
          <TabsContent value="menu" className="space-y-6">
            <OwnerMenuManager />
          </TabsContent>

          {/* ---------- TABLE QR STANDS ---------- */}
          <TabsContent value="qr-stands" className="space-y-6">
            <OwnerQrStands />
          </TabsContent>

          {/* ---------- SETTINGS ---------- */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid lg:grid-cols-5 gap-6 items-start">
              <Card className="lg:col-span-3 border-kesari-100 rounded-3xl shadow-sm">
                <CardHeader>
                  <CardTitle className="font-serif text-kesari-900 flex items-center gap-2"><Building2 className="w-5 h-5 text-kesari-600" /> My Bank & UPI — where payments go</CardTitle>
                  <CardDescription>Fill this once. Every customer QR and “Pay” button will send money here.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Payee / Business name (shown in UPI apps)</Label>
                      <Input value={draft.businessName} onChange={(e) => setDraft({ ...draft, businessName: e.target.value })} className="rounded-xl" placeholder="Urban Delights" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Your UPI ID (VPA) *</Label>
                      <Input value={draft.upiId} onChange={(e) => setDraft({ ...draft, upiId: e.target.value.trim() })} className="rounded-xl font-mono" placeholder="yourname@okhdfcbank" />
                      <p className="text-[11px] text-stone-400">From PhonePe / GPay / Paytm → your profile → UPI ID. Must contain “@”.</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Bank name</Label>
                      <Input value={draft.bankName} onChange={(e) => setDraft({ ...draft, bankName: e.target.value })} className="rounded-xl" placeholder="HDFC Bank" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Account holder name</Label>
                      <Input value={draft.accountHolderName} onChange={(e) => setDraft({ ...draft, accountHolderName: e.target.value })} className="rounded-xl" placeholder="Urban Delights" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Account number</Label>
                      <Input value={draft.accountNumber} onChange={(e) => setDraft({ ...draft, accountNumber: e.target.value.replace(/[^\d]/g, "") })} className="rounded-xl font-mono" placeholder="50200012345678" inputMode="numeric" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>IFSC</Label>
                      <Input value={draft.ifsc} onChange={(e) => setDraft({ ...draft, ifsc: e.target.value.toUpperCase() })} className="rounded-xl font-mono" placeholder="HDFC0001234" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Owner phone (for payment alerts)</Label>
                      <Input value={draft.ownerPhone} onChange={(e) => setDraft({ ...draft, ownerPhone: e.target.value })} className="rounded-xl" placeholder="+91 …" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Owner login</Label>
                      <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-600 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">{session?.user?.email || "Not signed in — anyone can use this console"}</span>
                      </div>
                      <p className="text-[11px] text-stone-400">Access is open to everyone. Sign in with any account to personalize this console.</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-100">
                      <div><div className="font-semibold text-sm">Accept UPI payments</div><div className="text-xs text-stone-400">QR + UPI apps → your bank</div></div>
                      <Switch checked={draft.acceptUpi} onCheckedChange={(v) => setDraft({ ...draft, acceptUpi: v })} />
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-100">
                      <div><div className="font-semibold text-sm">Accept Cash</div><div className="text-xs text-stone-400">At counter / on delivery</div></div>
                      <Switch checked={draft.acceptCash} onCheckedChange={(v) => setDraft({ ...draft, acceptCash: v })} />
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-100">
                      <div><div className="font-semibold text-sm">Accept Card at counter</div><div className="text-xs text-stone-400">Show “pay at counter” option</div></div>
                      <Switch checked={draft.acceptCardAtCounter} onCheckedChange={(v) => setDraft({ ...draft, acceptCardAtCounter: v })} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      className="bg-kesari-600 hover:bg-kesari-700 text-white rounded-xl font-bold px-6"
                      onClick={() => {
                        if (!draft.upiId.includes("@")) { toast.error("UPI ID must contain @ — e.g. name@okhdfcbank"); return; }
                        updateOwnerSettings(draft);
                      }}
                    >
                      <Check className="w-4 h-4 mr-1" /> Save bank / UPI settings
                    </Button>
                    <Button variant="outline" className="rounded-xl" onClick={() => copyText(draft.upiId, "UPI ID")}>
                      <Copy className="w-4 h-4 mr-1" /> Copy UPI ID
                    </Button>
                    <Button variant="outline" className="rounded-xl" onClick={() => copyText(`${draft.businessName}\nBank: ${draft.bankName}\nAccount: ${draft.accountNumber}\nIFSC: ${draft.ifsc}\nUPI: ${draft.upiId}`, "Bank details")}>
                      <Copy className="w-4 h-4 mr-1" /> Copy bank details
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 space-y-6">
                <Card className="border-kesari-100 rounded-3xl shadow-sm">
                  <CardHeader>
                    <CardTitle className="font-serif text-kesari-900 flex items-center gap-2"><QrCode className="w-5 h-5 text-kesari-600" /> Your payment QR</CardTitle>
                    <CardDescription>Live preview — this is what customers scan. Try a test amount:</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-500">₹</span>
                      <Input value={testAmount} onChange={(e) => setTestAmount(e.target.value.replace(/[^\d.]/g, ""))} className="rounded-xl" inputMode="decimal" placeholder="250" />
                    </div>
                    <div className="flex justify-center p-5 bg-white rounded-2xl border-2 border-dashed border-kesari-200">
                      <QRCodeSVG value={testUpiLink} size={180} level="H" />
                    </div>
                    <p className="text-xs text-stone-500 text-center break-all font-mono">{testUpiLink}</p>
                    <a href={testUpiLink} className="block">
                      <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold">Test: Open in my UPI app</Button>
                    </a>
                    <p className="text-[11px] text-stone-400 text-center">On a real order the amount auto-fills with the bill total.</p>
                  </CardContent>
                </Card>

                <Card className="border-kesari-100 rounded-3xl shadow-sm">
                  <CardHeader>
                    <CardTitle className="font-serif text-kesari-900 flex items-center gap-2"><Upload className="w-5 h-5 text-kesari-600" /> My own scanner photo</CardTitle>
                    <CardDescription>Already have a printed scanner / standee? Upload it — customers will see YOUR scanner on the payment screen.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {draft.scannerImageUrl ? (
                      <div className="space-y-3">
                        <img src={draft.scannerImageUrl} alt="Owner scanner" loading="lazy" decoding="async" className="w-full max-h-64 object-contain rounded-2xl border border-stone-200 bg-white p-2" />
                        <div className="flex gap-2">
                          <Button variant="outline" className="flex-1 rounded-xl" onClick={() => scannerRef.current?.click()}>Replace photo</Button>
                          <Button variant="outline" className="rounded-xl text-red-600 border-red-200" onClick={() => { updateOwnerSettings({ scannerImageUrl: "" }); setDraft({ ...draft, scannerImageUrl: "" }); }}>Remove</Button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => scannerRef.current?.click()} className="w-full border-2 border-dashed border-kesari-200 rounded-2xl p-8 text-center hover:bg-kesari-50 transition-colors">
                        <Upload className="w-8 h-8 mx-auto text-kesari-400 mb-2" />
                        <span className="text-sm font-semibold text-kesari-700">Tap to upload your scanner photo</span>
                        <span className="block text-xs text-stone-400 mt-1">PhonePe / GPay / Paytm QR standee photo works best</span>
                      </button>
                    )}
                    <input ref={scannerRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleScannerUpload(e.target.files?.[0])} />
                    <p className="text-[11px] text-stone-400">No photo? No problem — the auto-generated QR from your UPI ID is shown instead.</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <p className="text-center text-xs text-stone-400 py-8">
          Owner Console • Urban Delights • Payments settle directly to {ownerSettings.upiId} ({ownerSettings.bankName})
        </p>
      </main>
    </div>
  );
};

export default OwnerDashboard;
