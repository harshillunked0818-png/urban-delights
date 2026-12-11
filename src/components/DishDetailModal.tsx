import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { MenuItem } from "@/data/restaurantData";
import { useRestaurant } from "@/context/RestaurantContext";
import { Flame, Clock, Sparkles, Plus, Minus, Check, Heart } from "lucide-react";

interface DishDetailModalProps {
  item: MenuItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DishDetailModal: React.FC<DishDetailModalProps> = ({
  item,
  open,
  onOpenChange,
}) => {
  const { addToCart, orderType, selectedTable } = useRestaurant();
  const [quantity, setQuantity] = useState(1);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>({});
  const [specialInstructions, setSpecialInstructions] = useState("");

  if (!item) return null;

  // Initialize defaults for options if needed
  const handleOptionSelect = (optionName: string, choiceLabel: string) => {
    setSelectedChoices((prev) => ({ ...prev, [optionName]: choiceLabel }));
  };

  // Calculate extra price from chosen options
  let extraPrice = 0;
  if (item.options) {
    item.options.forEach((opt) => {
      const chosenLabel = selectedChoices[opt.name] || opt.choices[0]?.label;
      const match = opt.choices.find((c) => c.label === chosenLabel);
      if (match) extraPrice += match.extraPrice;
    });
  }

  const finalUnitPrice = item.price + extraPrice;
  const totalPrice = finalUnitPrice * quantity;

  const handleAdd = () => {
    const choicesList: string[] = [];
    if (item.options) {
      item.options.forEach((opt) => {
        const chosen = selectedChoices[opt.name] || opt.choices[0]?.label;
        if (chosen) choicesList.push(chosen);
      });
    }

    addToCart(item, quantity, choicesList, specialInstructions);
    onOpenChange(false);
    // Reset state
    setQuantity(1);
    setSpecialInstructions("");
    setSelectedChoices({});
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden bg-[#FFFDF9] border-kesari-200">
        {/* Dish Hero Image */}
        <div className="relative h-56 sm:h-64 w-full bg-stone-100 overflow-hidden">
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

          <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
            {item.isChefSpecial && (
              <Badge className="bg-kesari-500 text-white font-semibold text-xs border-0 shadow">
                <Sparkles className="w-3 h-3 mr-1" />
                Chef's Signature
              </Badge>
            )}
            {item.isBestSeller && (
              <Badge className="bg-amber-500 text-stone-950 font-bold text-xs border-0 shadow">
                Best Seller
              </Badge>
            )}
          </div>

          <div className="absolute bottom-3 left-4 right-4 text-white">
            <h2 className="font-serif text-2xl font-bold tracking-tight text-white drop-shadow">
              {item.name}
            </h2>
            {item.hindiName && (
              <p className="text-amber-200 text-xs font-serif italic drop-shadow">
                {item.hindiName}
              </p>
            )}
          </div>
        </div>

        {/* Content body */}
        <div className="p-5 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block"></span>
                100% Pure Veg
              </span>

              {item.isJainAvailable && (
                <span className="font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  Jain Friendly Available
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-stone-500 font-medium">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-stone-400" />
                {item.prepTimeMinutes} mins
              </span>
              {item.calories && (
                <span>{item.calories} kcal</span>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-stone-600 text-sm leading-relaxed">
            {item.description}
          </p>

          {/* Spice level badge */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-stone-700">Spice Level:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((lvl) => (
                <Flame
                  key={lvl}
                  className={`w-4 h-4 ${
                    lvl <= item.spiceLevel
                      ? "text-kesari-500 fill-kesari-500"
                      : "text-stone-200"
                  }`}
                />
              ))}
              <span className="text-xs text-stone-500 ml-1">
                {item.spiceLevel === 1 ? "Mild & Gentle" : item.spiceLevel === 2 ? "Traditional Medium" : "Fiery Spicy"}
              </span>
            </div>
          </div>

          {/* Options (if dish has choices) */}
          {item.options &&
            item.options.map((opt) => (
              <div key={opt.name} className="space-y-2 pt-2 border-t border-kesari-100">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  {opt.name}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {opt.choices.map((choice) => {
                    const isSelected =
                      (selectedChoices[opt.name] || opt.choices[0].label) === choice.label;
                    return (
                      <button
                        key={choice.label}
                        type="button"
                        onClick={() => handleOptionSelect(opt.name, choice.label)}
                        className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between ${
                          isSelected
                            ? "border-kesari-500 bg-kesari-50 text-kesari-900 font-bold"
                            : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                        }`}
                      >
                        <span>{choice.label}</span>
                        {choice.extraPrice > 0 && (
                          <span className="text-[11px] text-kesari-600 font-semibold">
                            +₹{choice.extraPrice}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

          {/* Special notes */}
          <div className="space-y-1.5 pt-2 border-t border-kesari-100">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-700">
              Kitchen Instructions (Optional)
            </label>
            <Textarea
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g. Extra mint chutney, mild chili, no garnish..."
              className="text-base md:text-sm rounded-xl border-stone-200 resize-none bg-white focus-visible:ring-kesari-500"
              rows={2}
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 bg-stone-50 border-t border-kesari-200 flex items-center justify-between gap-3">
          {/* Quantity stepper */}
          <div className="flex items-center border border-stone-200 bg-white rounded-xl p-1 shadow-xs">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="h-10 w-10 rounded-lg text-stone-600 hover:text-kesari-600"
            >
              <Minus className="w-4 h-4" />
            </Button>
            <span className="w-8 text-center font-bold text-sm text-stone-900">
              {quantity}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setQuantity(quantity + 1)}
              className="h-10 w-10 rounded-lg text-stone-600 hover:text-kesari-600"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {/* Add button */}
          <Button
            type="button"
            onClick={handleAdd}
            className="flex-1 bg-kesari-500 hover:bg-kesari-600 text-white rounded-xl font-bold h-10 px-4 text-sm shadow-sm flex items-center justify-between"
          >
            <span>
              {orderType === "dine-in" && selectedTable
                ? `Add to Table ${selectedTable}`
                : "Add to Cart"}
            </span>
            <span className="bg-black/20 px-2 py-0.5 rounded-lg text-xs font-mono">
              ₹{totalPrice}
            </span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
