"use client";

import React, { useState, useMemo } from "react";
import { useSearchParams, Link, useLocation } from "react-router-dom";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRestaurant } from "@/context/RestaurantContext";
import { DishDetailModal } from "@/components/DishDetailModal";
import { CartDrawer } from "@/components/CartDrawer";
import {
  MENU_CATEGORIES,
  RESTAURANT_INFO,
  type MenuItem,
} from "@/data/restaurantData";
import {
  Search,
  UtensilsCrossed,
  Crown,
  Flame,
  Soup,
  Coffee,
  Wheat,
  Sparkles,
  GlassWater,
  Plus,
  ArrowRight,
  Clock,
  Flame as FlameIcon,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  all: UtensilsCrossed,
  specials: Crown,
  starters: Flame,
  mains: Soup,
  tiffin: Coffee,
  breads: Wheat,
  desserts: Sparkles,
  beverages: GlassWater,
};

export const MenuPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [activeCategory, setActiveCategory] = useState<string>(
    searchParams.get("category") || "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const {
    cart,
    addToCart,
    cartItemCount,
    orderType,
    selectedTable,
    menuItems,
    menuLoading,
  } = useRestaurant();

  // Check if cart drawer should open from URL param
  const openCartFromUrl = searchParams.get("drawer") === "cart";

  // Filter menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCategory =
        activeCategory === "all" || item.category === activeCategory;
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.hindiName &&
          item.hindiName.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCategory && matchSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  const handleAddToCart = (item: MenuItem) => {
    addToCart(item, 1);
    setCartDrawerOpen(true);
  };

  const handleOpenDish = (item: MenuItem) => {
    setSelectedDish(item);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900 pb-24">
      {/* Top Banner / Hero */}
      <div className="bg-gradient-to-r from-kesari-600 via-kesari-500 to-amber-600 text-white px-4 py-8 sm:py-12 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1585488373672-7b2a1e498963?auto=format&fit=crop&w=1920&q=80')] opacity-20 pointer-events-none"></div>
        <div className="max-w-7xl mx-auto relative z-10 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/20 text-amber-100 text-xs font-medium border border-white/20">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            100% Pure Vegetarian • Family Recipes Since 1955
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl font-extrabold tracking-tight mb-2">
            {RESTAURANT_INFO.name}
          </h1>
          <p className="text-amber-100 text-lg max-w-2xl mx-auto leading-relaxed">
            {RESTAURANT_INFO.tagline} — Authentic small-town Indian delicacies,
            royal saffron traditions, and warm hospitality.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <span className="flex items-center gap-1.5 text-amber-100/90 text-sm">
              <Clock className="w-4 h-4 text-amber-300" />
              {RESTAURANT_INFO.timing}
            </span>
            <span className="flex items-center gap-1.5 text-amber-100/90 text-sm">
              <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
              {RESTAURANT_INFO.address}
            </span>
          </div>
        </div>
      </div>

      {/* Search & Category Bar */}
      <div className="max-w-7xl mx-auto px-4 py-6 sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-sm">
        <div className="flex flex-col lg:flex-row gap-4 lg:items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <Input
              type="text"
              placeholder="Search dishes, ingredients, or Hindi names..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-3 rounded-2xl border border-kesari-200 bg-white text-stone-900 focus-visible:ring-2 focus-visible:ring-kesari-500 outline-none"
            />
          </div>

          <div className="flex-1 lg:w-auto">
            <Tabs
              defaultValue="all"
              value={activeCategory}
              onValueChange={setActiveCategory}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-1 bg-white/50 rounded-2xl border border-kesari-100 backdrop-blur-sm">
                {MENU_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.id] || UtensilsCrossed;
                  return (
                    <TabsTrigger
                      key={cat.id}
                      value={cat.id}
                      className={`flex flex-col items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-medium transition-all ${
                        activeCategory === cat.id
                          ? "bg-kesari-50 border-kesari-300 text-kesari-700 shadow-sm"
                          : "text-stone-500 hover:text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="leading-none">{cat.label}</span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-stone-900">
              {filteredItems.length === 0 ? "No dishes found" : "Our Menu"}
            </h2>
            <p className="text-stone-500 text-sm">
              {filteredItems.length} dish{filteredItems.length !== 1 ? "s" : ""} available
            </p>
          </div>
          {cartItemCount > 0 && (
            <Button
              onClick={() => setCartDrawerOpen(true)}
              className="bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-semibold gap-2 shadow-lg shadow-kesari-500/30"
            >
              Cart ({cartItemCount}) <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>

        {menuLoading && filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-full bg-kesari-50 flex items-center justify-center text-kesari-500 mb-4 animate-pulse">
              <UtensilsCrossed className="w-10 h-10 opacity-60" />
            </div>
            <h3 className="font-serif font-bold text-stone-900 text-lg mb-2">
              Setting the table…
            </h3>
            <p className="text-stone-500 max-w-xs mx-auto">
              Loading today's menu from the kitchen.
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
              <Search className="w-10 h-10 opacity-50" />
            </div>
            <h3 className="font-serif font-bold text-stone-900 text-lg mb-2">
              No dishes found
            </h3>
            <p className="text-stone-500 max-w-xs mx-auto">
              Try adjusting your search or category filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => (
              <Card
                key={item.id}
                className="bg-white border border-kesari-100 rounded-3xl overflow-hidden hover:shadow-xl transition-all group cursor-pointer"
                onClick={() => handleOpenDish(item)}
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                  <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                    {item.isChefSpecial && (
                      <Badge className="bg-kesari-500 text-white font-bold text-xs border-0 shadow">
                        <Sparkles className="w-3 h-3 mr-1" />
                        Chef's Signature
                      </Badge>
                    )}
                    {item.isBestSeller && (
                      <Badge className="bg-amber-500 text-stone-950 font-bold text-xs border-0 shadow">
                        Best Seller
                      </Badge>
                    )}
                    {item.isJainAvailable && (
                      <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-bold border-0 px-2 py-0.5">
                        Jain Friendly
                      </Badge>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
                    <div className="flex items-center gap-1">
                      <FlameIcon className="w-3 h-3 text-amber-400" />
                      <span className="text-xs font-bold text-white">
                        {item.spiceLevel === 1 ? "Mild" : item.spiceLevel === 2 ? "Medium" : "Spicy"}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-white bg-black/40 px-2 py-0.5 rounded-lg">
                      {item.prepTimeMinutes} mins
                    </span>
                  </div>
                </div>

                <CardHeader className="p-4 pt-3">
                  <CardTitle className="font-serif font-bold text-stone-900 text-base leading-tight">
                    {item.name}
                  </CardTitle>
                  {item.hindiName && (
                    <CardDescription className="text-[11px] text-kesari-600 font-serif italic mt-0.5">
                      {item.hindiName}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="p-4 pt-0">
                  <p className="text-xs text-stone-500 line-clamp-2 mb-3">
                    {item.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-1">
                      <span className="font-serif font-bold text-stone-900 text-lg">
                        ₹{item.price}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart(item);
                      }}
                      className="h-8 px-3 rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white text-xs font-semibold shadow-xs"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Floating cart bar (mobile/tablet) */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 px-4 bg-gradient-to-t from-[#FFFDF9] via-[#FFFDF9]/95 to-transparent">
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="w-full max-w-md mx-auto bg-kesari-600 hover:bg-kesari-700 text-white rounded-2xl p-4 shadow-xl flex items-center justify-between border border-kesari-400 transition-all active:scale-[0.99]"
          >
            <span className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-bold text-sm">
                {cartItemCount}
              </span>
              <span className="text-left">
                <span className="block font-bold text-sm">View Cart</span>
                <span className="block text-[11px] text-amber-100">Tap to review your order</span>
              </span>
            </span>
            <span className="flex items-center gap-2 font-bold text-sm">
              Cart <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* Dish Detail Modal */}
      <DishDetailModal
        item={selectedDish}
        open={selectedDish !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedDish(null);
        }}
      />

      {/* Cart Drawer */}
      <CartDrawer open={cartDrawerOpen || openCartFromUrl} onOpenChange={setCartDrawerOpen} />
    </div>
  );
};

export default MenuPage;
