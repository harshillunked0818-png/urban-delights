import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useRestaurant } from "@/context/RestaurantContext";
import { RESTAURANT_TABLES, RESTAURANT_INFO } from "@/data/restaurantData";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CallWaiterDialog } from "@/components/CallWaiterDialog";
import {
  UtensilsCrossed,
  Bell,
  Sparkles,
  ArrowRight,
  Flame,
  CheckCircle,
  Clock,
  Heart,
  QrCode,
} from "lucide-react";
import { toast } from "sonner";

const TableDiningPage: React.FC = () => {
  const { tableId } = useParams<{ tableId: string }>();
  const navigate = useNavigate();
  const { setSelectedTable, setOrderType, addToCart, cartItemCount, menuItems } = useRestaurant();
  const [callWaiterOpen, setCallWaiterOpen] = useState(false);

  // Normalize table number (e.g. "T-04", "t-04", "4" -> "T-04")
  const formattedTableNumber = React.useMemo(() => {
    if (!tableId) return "T-01";
    if (tableId.toUpperCase().startsWith("T-")) return tableId.toUpperCase();
    const num = parseInt(tableId, 10);
    return isNaN(num) ? "T-01" : `T-${num < 10 ? "0" + num : num}`;
  }, [tableId]);

  const tableData = RESTAURANT_TABLES.find((t) => t.tableNumber === formattedTableNumber) || {
    id: 99,
    tableNumber: formattedTableNumber,
    section: "Indoor AC Courtyard",
    capacity: 4,
    status: "available",
  };

  useEffect(() => {
    setSelectedTable(formattedTableNumber);
    setOrderType("dine-in");
    toast.success(`Welcome to Urban Delights!`, {
      description: `You are connected to Table ${formattedTableNumber} (${tableData.section}).`,
    });
    // Only re-run when the table changes — setters are stable, section is derived.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formattedTableNumber]);

  const featuredSpecials = menuItems.filter((item) => item.isChefSpecial || item.isBestSeller).slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900 pb-20">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-kesari-700 via-kesari-600 to-amber-700 text-white px-4 py-8 sm:py-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-4xl mx-auto text-center space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/20 text-amber-200 text-xs font-medium border border-amber-400/20">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Contactless Table Dining Experience
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-tight">
            Welcome to Urban Delights
          </h1>

          <div className="flex items-center justify-center gap-3 pt-1">
            <div className="px-4 py-1.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-mono text-xl font-bold flex items-center gap-2">
              <QrCode className="w-5 h-5 text-amber-300" />
              <span>Table {formattedTableNumber}</span>
            </div>
            <Badge className="bg-amber-400 text-stone-950 font-semibold px-3 py-1 text-xs">
              {tableData.section}
            </Badge>
          </div>

          <p className="text-amber-100 text-sm max-w-lg mx-auto pt-1 leading-relaxed">
            Order delicious royal Indian curries, tandoor starters & saffron desserts directly from your phone. Our kitchen prepares every dish freshly to your table.
          </p>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Button
              size="lg"
              onClick={() => navigate("/menu")}
              className="bg-white text-kesari-700 hover:bg-amber-50 rounded-2xl font-bold shadow-lg gap-2 text-sm sm:text-base px-6"
            >
              <UtensilsCrossed className="w-4 h-4" />
              Browse Full Menu & Order
              <ArrowRight className="w-4 h-4" />
            </Button>

            <Button
              size="lg"
              variant="outline"
              onClick={() => setCallWaiterOpen(true)}
              className="bg-transparent border-white/40 text-white hover:bg-white/10 rounded-2xl font-semibold gap-2 text-sm"
            >
              <Bell className="w-4 h-4 text-amber-300 animate-bounce" />
              Call Server for Assistance
            </Button>
          </div>
        </div>
      </div>

      {/* Recommended for this table */}
      <div className="max-w-4xl mx-auto px-4 pt-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs uppercase tracking-wider text-kesari-600 font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Today's Chef Recommendations
            </div>
            <h2 className="font-serif text-2xl font-bold text-stone-900 mt-1">
              Top Starters & Table Specials
            </h2>
          </div>
          <Link to="/menu">
            <Button variant="ghost" className="text-kesari-600 hover:text-kesari-700 font-semibold text-xs gap-1">
              View All Dishes <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {featuredSpecials.map((dish) => (
            <div
              key={dish.id}
              className="bg-white border border-kesari-200/80 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex gap-4 group"
            >
              <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-stone-100 relative">
                <img
                  src={dish.image}
                  alt={dish.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {dish.isChefSpecial && (
                  <span className="absolute top-1 left-1 bg-kesari-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                    Chef Pick
                  </span>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-stone-900 text-base leading-tight">
                      {dish.name}
                    </h3>
                  </div>
                  {dish.hindiName && (
                    <div className="text-[11px] text-muted-foreground font-serif">
                      {dish.hindiName}
                    </div>
                  )}
                  <p className="text-xs text-stone-500 line-clamp-2 mt-1">
                    {dish.description}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-stone-100">
                  <div className="font-bold text-stone-900 text-base">
                    ₹{dish.price}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => addToCart(dish, 1)}
                    className="h-8 px-3 rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white text-xs font-semibold shadow-xs"
                  >
                    + Add to Table
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Dine-In Perks card */}
        <div className="mt-10 bg-amber-50/70 border border-amber-200 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-serif font-bold text-stone-900 text-lg">
              Enjoying your dine-in experience?
            </h4>
            <p className="text-xs text-stone-600">
              Need fresh glasses, extra chutney, or the final check? Tap below anytime without having to wave down staff.
            </p>
          </div>
          <Button
            onClick={() => setCallWaiterOpen(true)}
            variant="outline"
            className="rounded-xl border-kesari-400 text-kesari-800 bg-white hover:bg-kesari-50 font-semibold gap-2 shrink-0"
          >
            <Bell className="w-4 h-4 text-kesari-600" />
            Request Table Service
          </Button>
        </div>
      </div>

      {/* Floating cart bar for mobile table diners */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 max-w-md mx-auto z-40">
          <Link to="/menu?drawer=cart">
            <div className="bg-kesari-600 hover:bg-kesari-700 text-white rounded-2xl p-4 shadow-xl flex items-center justify-between cursor-pointer border border-kesari-400 transition-all hover:scale-[1.02]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-bold text-sm">
                  {cartItemCount}
                </div>
                <div>
                  <div className="font-bold text-sm">Table {formattedTableNumber} Order</div>
                  <div className="text-[11px] text-amber-100">Tap to review & send to kitchen</div>
                </div>
              </div>
              <div className="flex items-center gap-2 font-bold text-sm">
                <span>View Order</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* Call Waiter Dialog */}
      <CallWaiterDialog
        open={callWaiterOpen}
        onOpenChange={setCallWaiterOpen}
        tableNumber={formattedTableNumber}
      />
    </div>
  );
};

export default TableDiningPage;
