import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRestaurant } from "@/context/RestaurantContext";
import { Bell, Droplets, Receipt, Sparkles, Utensils, MessageSquare } from "lucide-react";

interface CallWaiterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tableNumber: string;
}

export const CallWaiterDialog: React.FC<CallWaiterDialogProps> = ({
  open,
  onOpenChange,
  tableNumber,
}) => {
  const { callWaiter } = useRestaurant();
  const [customNote, setCustomNote] = useState("");
  const [selectedQuickAction, setSelectedQuickAction] = useState<string | null>(null);

  const handleAction = (type: "water" | "bill" | "waiter" | "clean" | "custom", label: string) => {
    callWaiter(tableNumber, type, customNote ? `${label} - ${customNote}` : label);
    setCustomNote("");
    setSelectedQuickAction(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] bg-[#FFFDF9] border-kesari-200">
        <DialogHeader className="text-left">
          <div className="w-12 h-12 rounded-2xl bg-kesari-100 flex items-center justify-center text-kesari-600 mb-2">
            <Bell className="w-6 h-6 animate-bounce" />
          </div>
          <DialogTitle className="font-serif text-2xl text-kesari-900">
            Call Server to Table {tableNumber}
          </DialogTitle>
          <DialogDescription className="text-kesari-800/80">
            Tap a quick request below or type a note. Our floor team will attend to you immediately!
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleAction("water", "Fresh Chilled Water requested")}
            className="h-auto py-3 px-3.5 flex flex-col items-start gap-1 text-left border-kesari-200 hover:border-kesari-500 hover:bg-kesari-50 rounded-xl transition-all"
          >
            <div className="flex items-center gap-2 text-kesari-600 font-semibold text-sm">
              <Droplets className="w-4 h-4 text-blue-500" />
              Drinking Water
            </div>
            <span className="text-xs text-muted-foreground">Chilled or normal water</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleAction("bill", "Requesting Bill & Payment QR")}
            className="h-auto py-3 px-3.5 flex flex-col items-start gap-1 text-left border-kesari-200 hover:border-kesari-500 hover:bg-kesari-50 rounded-xl transition-all"
          >
            <div className="flex items-center gap-2 text-kesari-600 font-semibold text-sm">
              <Receipt className="w-4 h-4 text-amber-600" />
              Request Bill
            </div>
            <span className="text-xs text-muted-foreground">UPI QR, Card, or Cash</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleAction("waiter", "Captain / Waiter assistance requested")}
            className="h-auto py-3 px-3.5 flex flex-col items-start gap-1 text-left border-kesari-200 hover:border-kesari-500 hover:bg-kesari-50 rounded-xl transition-all"
          >
            <div className="flex items-center gap-2 text-kesari-600 font-semibold text-sm">
              <Utensils className="w-4 h-4 text-kesari-600" />
              Extra Cutlery / Bowls
            </div>
            <span className="text-xs text-muted-foreground">Spoons, tissues, plates</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleAction("clean", "Table clean-up requested")}
            className="h-auto py-3 px-3.5 flex flex-col items-start gap-1 text-left border-kesari-200 hover:border-kesari-500 hover:bg-kesari-50 rounded-xl transition-all"
          >
            <div className="flex items-center gap-2 text-kesari-600 font-semibold text-sm">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Clean Table
            </div>
            <span className="text-xs text-muted-foreground">Clear plates & wipe</span>
          </Button>
        </div>

        <div className="space-y-2 pt-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-kesari-900 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-kesari-500" />
            Custom Message (Optional)
          </label>
          <Textarea
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g. Please bring extra green chutney, or baby chair needed..."
            className="rounded-xl border-kesari-200 bg-white resize-none text-sm focus-visible:ring-kesari-500"
            rows={2}
          />
          <Button
            type="button"
            disabled={!customNote.trim()}
            onClick={() => handleAction("custom", customNote)}
            className="w-full mt-2 rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white font-medium"
          >
            Send Custom Request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
