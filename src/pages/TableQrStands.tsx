import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { RESTAURANT_TABLES, RESTAURANT_INFO } from "@/data/restaurantData";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRestaurant } from "@/context/RestaurantContext";
import { Link, useNavigate } from "react-router-dom";
import {
  Printer,
  ArrowLeft,
  Sparkles,
  ExternalLink,
  Flame,
  UtensilsCrossed,
  Crown,
  Share2,
} from "lucide-react";
import { toast } from "sonner";

const TableQrStands: React.FC = () => {
  const { setSelectedTable, setOrderType } = useRestaurant();
  const navigate = useNavigate();
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const origin = window.location.origin;

  const filteredTables = RESTAURANT_TABLES.filter((t) => {
    if (selectedFilter === "all") return true;
    return t.section.toLowerCase().includes(selectedFilter.toLowerCase());
  });

  const handleTestTable = (tableNumber: string) => {
    setSelectedTable(tableNumber);
    setOrderType("dine-in");
    toast.success(`Simulating customer scan at Table ${tableNumber}!`);
    navigate(`/table/${tableNumber}`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900 pb-16">
      {/* Header */}
      <header className="border-b border-kesari-200 bg-white/95 backdrop-blur-md sticky top-0 z-40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="ghost" size="icon" className="rounded-full text-stone-600 hover:text-kesari-600">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-bold text-kesari-900">
                  Table QR Stand Generator
                </h1>
                <Badge className="bg-kesari-100 text-kesari-800 border-kesari-300">
                  12 Stands Ready
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Official tabletop QR stands for Kesari Foods dine-in contactless ordering.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handlePrint}
              className="bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl gap-2 font-medium shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Print Table Stands
            </Button>
          </div>
        </div>
      </header>

      {/* Explainer / Filter Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4 print:hidden">
        <div className="bg-gradient-to-r from-amber-50 via-kesari-50 to-orange-50 border border-kesari-200 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-kesari-100 text-kesari-700 text-xs font-semibold">
              <Crown className="w-3.5 h-3.5 text-kesari-500" />
              Smart Dining Ecosystem
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-kesari-900">
              Printable QR Stands for Every Restaurant Table
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              When guests sit down, they simply point their smartphone camera at the wooden stand on their table. It opens Kesari Foods' digital menu directly tied to their table number. Orders flow live into your kitchen!
            </p>
          </div>

          {/* Quick test filter */}
          <div className="flex flex-wrap gap-2">
            {["all", "verandah", "courtyard", "booth", "terrace"].map((sec) => (
              <Button
                key={sec}
                variant={selectedFilter === sec ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedFilter(sec)}
                className={`rounded-full text-xs capitalize ${
                  selectedFilter === sec
                    ? "bg-kesari-500 text-white"
                    : "border-kesari-200 bg-white hover:border-kesari-400"
                }`}
              >
                {sec}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Stands Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTables.map((table) => {
            const tableUrl = `${origin}/table/${table.tableNumber}`;

            return (
              <div
                key={table.id}
                className="bg-white rounded-3xl border-2 border-kesari-200 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col relative group"
              >
                {/* Brass / Heritage Table Stand Header */}
                <div className="bg-gradient-to-r from-kesari-800 via-kesari-700 to-amber-900 p-5 text-white text-center relative overflow-hidden">
                  <div className="absolute -top-12 -right-12 w-32 h-32 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>
                  
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span className="font-serif tracking-widest text-xs uppercase text-amber-200 font-semibold">
                      {RESTAURANT_INFO.name}
                    </span>
                    <Flame className="w-4 h-4 text-amber-400" />
                  </div>

                  <div className="font-mono text-3xl font-extrabold tracking-tight text-white my-1">
                    {table.tableNumber}
                  </div>
                  
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/20 text-amber-100 text-[11px] font-medium border border-amber-500/20">
                    <span>{table.section}</span>
                    <span>•</span>
                    <span>{table.capacity} Guests</span>
                  </div>
                </div>

                {/* QR Code Centerpiece */}
                <div className="p-6 flex-1 flex flex-col items-center justify-center text-center bg-[#FFFDF9]">
                  <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-kesari-300 shadow-inner flex flex-col items-center justify-center">
                    <QRCodeSVG
                      value={tableUrl}
                      size={180}
                      level="H"
                      includeMargin={true}
                      imageSettings={{
                        src: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=80&q=80",
                        x: undefined,
                        y: undefined,
                        height: 32,
                        width: 32,
                        excavate: true,
                      }}
                    />
                  </div>

                  <div className="mt-4 space-y-1">
                    <div className="font-serif font-bold text-stone-900 text-base">
                      Scan with Phone Camera
                    </div>
                    <p className="text-xs text-stone-600 max-w-[240px]">
                      Browse digital menu, customize dishes & order directly to this table.
                    </p>
                  </div>

                  <div className="mt-4 px-3 py-1.5 rounded-xl bg-kesari-50 border border-kesari-200 text-[11px] text-kesari-800 font-mono break-all max-w-full">
                    {tableUrl}
                  </div>
                </div>

                {/* Stand Footer Action (Hidden in print) */}
                <div className="border-t border-kesari-100 p-3 bg-stone-50/70 flex items-center justify-between gap-2 print:hidden">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(tableUrl);
                      toast.success(`Copied link for ${table.tableNumber}`);
                    }}
                    className="rounded-xl border-stone-200 text-xs text-stone-700 hover:text-kesari-600 hover:bg-white"
                  >
                    <Share2 className="w-3.5 h-3.5 mr-1" />
                    Copy Link
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => handleTestTable(table.tableNumber)}
                    className="bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl text-xs gap-1 font-medium shadow-xs"
                  >
                    <span>Test Scan</span>
                    <ExternalLink className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default TableQrStands;
