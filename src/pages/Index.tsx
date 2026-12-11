"use client";

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRestaurant } from "@/context/RestaurantContext";
import { ScanQrDialog } from "@/components/ScanQrDialog";
import { RESTAURANT_INFO, MENU_CATEGORIES } from "@/data/restaurantData";
import {
  ArrowRight,
  UtensilsCrossed,
  QrCode,
  Flame,
  Sparkles,
  Clock,
  MapPin,
  Phone,
  Instagram,
  Facebook,
  ChevronRight,
} from "lucide-react";

export const Index: React.FC = () => {
  const navigate = useNavigate();
  const { cartItemCount, menuItems } = useRestaurant();
  const [scanQrOpen, setScanQrOpen] = useState(false);

  // Featured dishes for homepage (chef specials & best sellers)
  const featuredDishes = menuItems.filter(
    (item) => item.isChefSpecial || item.isBestSeller
  ).slice(0, 6);

  const handleScanQr = () => {
    setScanQrOpen(true);
  };

  const handleBrowseMenu = () => {
    navigate("/menu");
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900">
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-kesari-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 shrink-0 rounded-2xl bg-kesari-600 flex items-center justify-center text-white shadow-lg shadow-kesari-500/40">
                <Flame className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-serif font-bold text-xl text-kesari-900 tracking-tight truncate">
                  Urban Delights
                </div>
                <div className="text-[10px] text-kesari-600 font-medium uppercase tracking-wider">
                  Small-Town Warmth
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-6 text-sm font-medium">
              <Link
                to="/menu"
                className="text-stone-700 hover:text-kesari-600 transition-colors"
              >
                Menu
              </Link>
              <button
                type="button"
                onClick={handleScanQr}
                className="text-stone-700 hover:text-kesari-600 transition-colors cursor-pointer"
              >
                Scan Table QR
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("about")}
                className="text-stone-700 hover:text-kesari-600 transition-colors cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("contact")}
                className="text-stone-700 hover:text-kesari-600 transition-colors cursor-pointer"
              >
                Contact
              </button>
            </div>

            <div className="flex items-center gap-3">
              <Button
                size="sm"
                onClick={handleBrowseMenu}
                className="hidden sm:flex bg-kesari-600 hover:bg-kesari-700 text-white px-4 py-2 rounded-xl font-semibold shadow-sm"
              >
                Order Online
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleScanQr}
                className="flex items-center gap-2 text-kesari-600 hover:text-kesari-700 border-kesari-200 hover:border-kesari-400 px-3 py-2 rounded-xl font-semibold"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Scan Table QR</span>
              </Button>
              {cartItemCount > 0 && (
                <Button
                  size="sm"
                  onClick={() => navigate("/menu?drawer=cart")}
                  className="flex items-center gap-2 bg-kesari-500 hover:bg-kesari-600 text-white px-3 py-2 rounded-xl font-semibold shadow-sm"
                >
                  <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs">
                    {cartItemCount}
                  </span>
                  Cart
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1585488373672-7b2a1e498963?auto=format&fit=crop&w=1080&q=70')] bg-cover bg-center opacity-25"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-kesari-50/40"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="pt-20 lg:pt-32 pb-12 lg:pb-24 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 backdrop-blur text-kesari-700 text-xs font-medium border border-kesari-200 mb-6 inline-block">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              100% Pure Vegetarian • Family Recipes Since 1955
            </div>

            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-kesari-900 mb-6 leading-tight">
              Urban Delights
            </h1>
            <p className="text-lg sm:text-xl text-stone-700 max-w-2xl mx-auto mb-10 leading-relaxed">
              Authentic small-town Indian delicacies, royal saffron traditions,
              and warm hospitality. Order from your table or online — we bring
              the feast to you.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                onClick={handleBrowseMenu}
                className="bg-kesari-600 hover:bg-kesari-700 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-lg shadow-kesari-500/40 flex items-center gap-2"
              >
                View Full Menu <ArrowRight className="w-5 h-5" />
              </Button>
              <Button
                onClick={handleScanQr}
                variant="outline"
                className="px-8 py-4 rounded-2xl font-bold text-lg border-kesari-300 text-kesari-700 hover:bg-kesari-50 flex items-center gap-2"
              >
                <QrCode className="w-5 h-5" />
                Scan Table QR
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-stone-500">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-kesari-500" />
                <span>{RESTAURANT_INFO.timing}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-kesari-500" />
                <span>{RESTAURANT_INFO.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-kesari-500" />
                <span>{RESTAURANT_INFO.phone}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Dishes Section */}
      <section className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-kesari-50 text-kesari-700 text-xs font-medium border border-kesari-200 mb-4 inline-block">
              <Flame className="w-3.5 h-3.5 text-kesari-500" />
              Chef's Favorites
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-kesari-900 mb-4">
              Taste Our Signature Dishes
            </h2>
            <p className="text-stone-600 max-w-2xl mx-auto">
              Handpicked chef specials and best-sellers that define Urban
              Delights. Perfect for your first visit.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredDishes.map((dish) => (
              <Card
                key={dish.id}
                className="bg-white border border-kesari-100 rounded-3xl overflow-hidden hover:shadow-xl transition-all group"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={dish.image}
                    alt={dish.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    {dish.isChefSpecial && (
                      <Badge className="bg-kesari-500 text-white font-bold text-xs border-0 shadow">
                        <Sparkles className="w-3 h-3 mr-1" />
                        Chef's Signature
                      </Badge>
                    )}
                    {dish.isBestSeller && (
                      <Badge className="bg-amber-500 text-stone-950 font-bold text-xs border-0 shadow">
                        Best Seller
                      </Badge>
                    )}
                  </div>
                </div>

                <CardHeader className="p-5 pt-4">
                  <CardTitle className="font-serif font-bold text-stone-900 text-lg leading-tight">
                    {dish.name}
                  </CardTitle>
                  {dish.hindiName && (
                    <p className="text-[11px] text-kesari-600 font-serif italic mt-1">
                      {dish.hindiName}
                    </p>
                  )}
                </CardHeader>

                <CardContent className="p-5 pt-0">
                  <p className="text-xs text-stone-500 line-clamp-2 mb-4">
                    {dish.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-stone-900 text-lg">
                      ₹{dish.price}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => {
                        navigate("/menu");
                      }}
                      className="h-8 px-3 rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white text-xs font-semibold shadow-xs"
                    >
                      Order
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              to="/menu"
              className="text-kesari-600 font-semibold text-sm flex items-center gap-2 hover:text-kesari-700 transition-colors"
            >
              Explore Full Menu <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-kesari-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-kesari-900 mb-4">
              Order in Three Simple Steps
            </h2>
            <p className="text-stone-600 max-w-2xl mx-auto">
              Whether you're dining in or ordering online, getting your favorite
              Urban Delights dishes is effortless.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8 bg-white rounded-3xl border border-kesari-100 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-kesari-100 flex items-center justify-center text-kesari-600 mb-6 mx-auto">
                <QrCode className="w-7 h-7" />
              </div>
              <h3 className="font-serif font-bold text-xl text-kesari-900 mb-3">
                Scan Table QR
              </h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                Sit at any table and scan the QR code on the stand to open your
                digital menu tied to that table.
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-3xl border border-kesari-100 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-kesari-100 flex items-center justify-center text-kesari-600 mb-6 mx-auto">
                <UtensilsCrossed className="w-7 h-7" />
              </div>
              <h3 className="font-serif font-bold text-xl text-kesari-900 mb-3">
                Browse & Order
              </h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                Explore our full menu, customize your dishes, add special
                instructions, and place your order.
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-3xl border border-kesari-100 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-kesari-100 flex items-center justify-center text-kesari-600 mb-6 mx-auto">
                <Flame className="w-7 h-7" />
              </div>
              <h3 className="font-serif font-bold text-xl text-kesari-900 mb-3">
                Fresh to Your Table
              </h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                Our kitchen prepares your order fresh and serves it to your
                table or packs it for takeaway.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section — "Our Story" */}
      <section id="about" className="py-20 lg:py-24 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="relative">
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=70')] bg-cover bg-center rounded-3xl shadow-2xl"></div>
              <div className="absolute -inset-4 bg-kesari-600/20 rounded-3xl blur-3xl"></div>
              <div className="relative rounded-3xl overflow-hidden border border-white/60 bg-white/40 backdrop-blur-sm">
                <img
                  src="https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=70"
                  alt="Urban Delights restaurant interior"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover opacity-90"
                />
              </div>
              <div className="absolute bottom-6 left-6 flex items-center gap-3 bg-white/90 backdrop-blur px-4 py-2 rounded-full border border-kesari-200">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                <span className="text-xs font-semibold text-stone-700">
                  Open Daily • 11 AM – 11 PM
                </span>
              </div>
            </div>

            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-kesari-50 text-kesari-700 text-xs font-medium border border-kesari-200 mb-4 inline-block">
                <Sparkles className="w-3.5 h-3.5 text-kesari-500" />
                Our Story
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-kesari-900 mb-6">
                A Taste of Tradition Since 1955
              </h2>
              <p className="text-stone-600 text-lg leading-relaxed mb-6">
                Nestled in the heart of Heritage Town, Urban Delights has been
                serving generations of families with recipes passed down through
                three generations. From our signature Royal Kesari Halwa to the
                aromatic Handi Dum Biryani, every dish is prepared with love,
                pure desi ghee, and the finest Kashmiri saffron.
              </p>
              <p className="text-stone-600 text-lg leading-relaxed mb-8">
                We are 100% vegetarian, with Jain-friendly options available on
                request. Our clay oven tandoor, slow-simmered curries, and
                handcrafted sweets bring the royal flavors of small-town India
                to your table.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-kesari-50 rounded-2xl border border-kesari-100">
                  <MapPin className="w-4 h-4 text-kesari-600" />
                  <div>
                    <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                      Visit Us
                    </div>
                    <div className="text-sm font-medium text-stone-900">
                      {RESTAURANT_INFO.address}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-kesari-50 rounded-2xl border border-kesari-100">
                  <Phone className="w-4 h-4 text-kesari-600" />
                  <div>
                    <div className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                      Call Us
                    </div>
                    <div className="text-sm font-medium text-stone-900">
                      {RESTAURANT_INFO.phone}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact / CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-kesari-600 via-kesari-500 to-amber-600 rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-xl shadow-kesari-500/30">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=70')] bg-cover bg-center opacity-20"></div>
            <div className="relative z-10 text-center">
              <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-4">
                Ready to Feast?
              </h2>
              <p className="text-amber-100 text-lg mb-8 max-w-xl mx-auto">
                Order online for delivery or takeaway, or scan the table QR
                when you dine in with us.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button
                  onClick={handleBrowseMenu}
                  className="bg-white text-kesari-700 hover:bg-amber-50 px-8 py-3 rounded-2xl font-bold text-lg shadow-lg"
                >
                  Order Online
                </Button>
                <Button
                  onClick={handleScanQr}
                  variant="outline"
                  className="px-8 py-3 rounded-2xl font-bold text-lg border-white/30 text-white hover:bg-white/20"
                >
                  Scan Table QR
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer — Contact destination */}
      <footer id="contact" className="border-t border-kesari-100 bg-white py-12 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-1 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-xl bg-kesari-600 flex items-center justify-center text-white">
                  <Flame className="w-4 h-4" />
                </div>
                <div className="font-serif font-bold text-lg text-kesari-900">
                  Urban Delights
                </div>
              </div>
              <p className="text-stone-600 text-sm leading-relaxed max-w-xs">
                Small-town warmth, royal saffron traditions. 100% pure
                vegetarian family restaurant since 1955.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-stone-900 mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-stone-600">
                <li>
                  <Link to="/menu" className="hover:text-kesari-600 transition-colors">
                    Full Menu
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleScanQr}
                    className="hover:text-kesari-600 transition-colors cursor-pointer"
                  >
                    Scan Table QR
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection("about")}
                    className="hover:text-kesari-600 transition-colors cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection("contact")}
                    className="hover:text-kesari-600 transition-colors cursor-pointer"
                  >
                    Contact
                  </button>
                </li>
                <li>
                  <Link to="/owner" className="hover:text-kesari-600 transition-colors">
                    Owner Console
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-stone-900 mb-4">Contact</h4>
              <ul className="space-y-2 text-sm text-stone-600">
                <li className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-kesari-500" />
                  {RESTAURANT_INFO.address}
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-kesari-500" />
                  {RESTAURANT_INFO.phone}
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 text-kesari-500">✉</span>
                  {RESTAURANT_INFO.email}
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-stone-900 mb-4">Follow Us</h4>
              <div className="flex gap-3">
                <a href="#" className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 hover:bg-kesari-600 hover:text-white transition-all">
                  <Instagram className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 hover:bg-kesari-600 hover:text-white transition-all">
                  <Facebook className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-kesari-100 pt-8 text-center">
            <p className="text-xs text-stone-500">
              © {new Date().getFullYear()} Urban Delights. All rights reserved.
              FSSAI License: {RESTAURANT_INFO.fssaiNumber}
            </p>
          </div>
        </div>
      </footer>

      {/* Real camera QR scanner */}
      <ScanQrDialog open={scanQrOpen} onOpenChange={setScanQrOpen} />
    </div>
  );
};

export default Index;