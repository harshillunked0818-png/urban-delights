import React, { useState } from "react";
import { useRestaurant } from "@/context/RestaurantContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RESTAURANT_TABLES } from "@/data/restaurantData";
import { CallWaiterDialog } from "./CallWaiterDialog";
import { ScanQrDialog } from "./ScanQrDialog";
import {
  QrCode,
  Bell,
  ChevronDown,
  ShoppingBag,
  Bike,
  Utensils,
  MapPin,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";

export const TableBanner: React.FC = () => {
  const { orderType, setOrderType, selectedTable, setSelectedTable } = useRestaurant();
  const [callWaiterOpen, setCallWaiterOpen] = useState(false);
  const [scanQrOpen, setScanQrOpen] = useState(false);

  return (
    <>
      <div className="bg-gradient-to-r from-kesari-50 via-amber-50 to-kesari-100/70 border-b border-kesari-200 px-4 py-2.5 transition-all">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          {/* Left: Mode selector & Table badge */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 bg-white/90 shadow-sm border border-kesari-200/80 rounded-full p-1 pl-1.5 pr-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 pl-1">
                Mode:
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2.5 rounded-full font-semibold text-kesari-700 hover:text-kesari-800 hover:bg-kesari-100 gap-1 text-xs"
                  >
                    {orderType === "dine-in" && (
                      <>
                        <Utensils className="w-3.5 h-3.5 text-kesari-500" />
                        Dine-In Table
                      </>
                    )}
                    {orderType === "takeaway" && (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                        Takeaway / Pickup
                      </>
                    )}
                    {orderType === "delivery" && (
                      <>
                        <Bike className="w-3.5 h-3.5 text-emerald-600" />
                        Home Delivery
                      </>
                    )}
                    <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56 bg-white border-kesari-200">
                  <DropdownMenuLabel className="text-xs text-stone-500">
                    Choose Dining Experience
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => {
                      setOrderType("dine-in");
                      if (!selectedTable) setSelectedTable("T-04");
                    }}
                    className="cursor-pointer gap-2 py-2"
                  >
                    <Utensils className="w-4 h-4 text-kesari-500" />
                    <div>
                      <div className="font-semibold text-xs">Dine-In (At Restaurant)</div>
                      <div className="text-[10px] text-muted-foreground">Order to table via QR</div>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setOrderType("delivery")}
                    className="cursor-pointer gap-2 py-2"
                  >
                    <Bike className="w-4 h-4 text-emerald-600" />
                    <div>
                      <div className="font-semibold text-xs">Home Delivery</div>
                      <div className="text-[10px] text-muted-foreground">Hot food to your doorstep</div>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setOrderType("takeaway")}
                    className="cursor-pointer gap-2 py-2"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-600" />
                    <div>
                      <div className="font-semibold text-xs">Self Takeaway</div>
                      <div className="text-[10px] text-muted-foreground">Pick up fresh at counter</div>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {orderType === "dine-in" && (
              <div className="flex items-center gap-1.5">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3 rounded-full bg-white border-kesari-300 text-stone-800 hover:border-kesari-500 gap-1.5 text-xs font-semibold shadow-xs"
                    >
                      <MapPin className="w-3.5 h-3.5 text-kesari-500" />
                      <span>Table: <strong className="text-kesari-600 font-mono">{selectedTable || "T-04"}</strong></span>
                      <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-64 max-h-72 overflow-y-auto bg-white border-kesari-200 custom-scrollbar">
                    <DropdownMenuLabel className="text-xs text-stone-500 flex justify-between items-center">
                      <span>Switch Active Table</span>
                      <span className="text-[10px] text-kesari-600 font-normal">12 Tables Available</span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {RESTAURANT_TABLES.map((t) => (
                      <DropdownMenuItem
                        key={t.id}
                        onClick={() => setSelectedTable(t.tableNumber)}
                        className={`cursor-pointer justify-between py-1.5 ${
                          selectedTable === t.tableNumber ? "bg-kesari-50 font-bold text-kesari-600" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">{t.tableNumber}</span>
                          <span className="text-xs text-muted-foreground font-normal">({t.section})</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] py-0 h-4 border-stone-200">
                          {t.capacity} seats
                        </Badge>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setScanQrOpen(true)}
                  className="h-8 px-2.5 text-xs text-stone-600 hover:text-kesari-600 hover:bg-white/80 rounded-full gap-1"
                  title="Simulate scanning table QR camera"
                >
                  <QrCode className="w-3.5 h-3.5 text-kesari-500" />
                  <span className="hidden sm:inline">Simulate QR Scan</span>
                </Button>
              </div>
            )}
          </div>

          {/* Right: Dine-in actions or fast delivery badge */}
          <div className="flex items-center gap-2">
            {orderType === "dine-in" ? (
              <>
                <Button
                  size="sm"
                  onClick={() => setCallWaiterOpen(true)}
                  className="h-8 px-3 rounded-full bg-kesari-500 hover:bg-kesari-600 text-white font-medium shadow-xs gap-1.5 text-xs"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Call Waiter</span>
                </Button>

                <Link to="/table-qr-stands">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 rounded-full bg-white/90 border-kesari-300 text-stone-700 hover:text-kesari-600 hover:border-kesari-400 gap-1.5 text-xs font-medium"
                  >
                    <QrCode className="w-3.5 h-3.5 text-kesari-600" />
                    <span className="hidden md:inline">Print Table QR Stands</span>
                  </Button>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-full border border-emerald-200">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  Free delivery on orders ₹500+
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Waiter Request Dialog */}
      {selectedTable && (
        <CallWaiterDialog
          open={callWaiterOpen}
          onOpenChange={setCallWaiterOpen}
          tableNumber={selectedTable}
        />
      )}

      {/* Scan QR Dialog */}
      <ScanQrDialog open={scanQrOpen} onOpenChange={setScanQrOpen} />
    </>
  );
};
