import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RESTAURANT_TABLES } from "@/data/restaurantData";
import { useRestaurant } from "@/context/RestaurantContext";
import { QrCode, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface ScanQrDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ScanQrDialog: React.FC<ScanQrDialogProps> = ({ open, onOpenChange }) => {
  const { setSelectedTable, setOrderType } = useRestaurant();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string>("T-04");
  const [isScanning, setIsScanning] = useState(false);

  const handleSimulateScan = (tableNum: string) => {
    setIsScanning(true);
    setTimeout(() => {
      setSelectedTable(tableNum);
      setOrderType("dine-in");
      setIsScanning(false);
      onOpenChange(false);
      toast.success(`Connected to Table ${tableNum}!`, {
        description: "Your orders and waiter requests are now synced with this table.",
      });
      navigate(`/menu?table=${tableNum}`);
    }, 600);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-[#FFFDF9] border-kesari-200">
        <DialogHeader className="text-left">
          <div className="w-12 h-12 rounded-2xl bg-kesari-100 flex items-center justify-center text-kesari-600 mb-2">
            <QrCode className="w-6 h-6" />
          </div>
          <DialogTitle className="font-serif text-2xl text-kesari-900">
            Scan or Select Table QR
          </DialogTitle>
          <DialogDescription className="text-kesari-800/80">
            In our restaurant, each table has an engraved wooden stand with a unique QR code. Simulate scanning one below:
          </DialogDescription>
        </DialogHeader>

        {/* Camera simulation viewport */}
        <div className="relative my-2 rounded-2xl overflow-hidden bg-gradient-to-b from-stone-900 via-stone-800 to-stone-900 p-6 text-white text-center flex flex-col items-center justify-center border border-kesari-400/30">
          <div className="w-40 h-40 border-2 border-dashed border-kesari-400 rounded-2xl flex flex-col items-center justify-center relative p-3">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-kesari-400 rounded-tl"></div>
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-kesari-400 rounded-tr"></div>
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-kesari-400 rounded-bl"></div>
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-kesari-400 rounded-br"></div>

            {isScanning ? (
              <div className="flex flex-col items-center justify-center space-y-2 animate-pulse">
                <Sparkles className="w-8 h-8 text-kesari-400 animate-spin" />
                <span className="text-xs text-amber-200 font-medium">Scanning Table QR...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2">
                <QrCode className="w-12 h-12 text-kesari-300" />
                <span className="text-xs text-stone-300 font-mono tracking-wider font-semibold">
                  KESARI {selected}
                </span>
              </div>
            )}
          </div>
          <p className="text-xs text-stone-300 mt-3">
            Simulated camera scanner detects table instantly
          </p>
        </div>

        {/* Quick Table Selector grid */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-kesari-900 flex items-center justify-between">
            <span>Select Table to Simulate (12 Tables)</span>
            <span className="text-muted-foreground font-normal lowercase">Indoor & Verandah</span>
          </label>
          <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
            {RESTAURANT_TABLES.map((t) => {
              const active = selected === t.tableNumber;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelected(t.tableNumber)}
                  className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center ${
                    active
                      ? "border-kesari-500 bg-kesari-500 text-white font-bold shadow-sm"
                      : "border-kesari-200 bg-white hover:border-kesari-400 text-stone-800"
                  }`}
                >
                  <span className="text-xs font-mono">{t.tableNumber}</span>
                  <span
                    className={`text-[10px] truncate max-w-full ${
                      active ? "text-amber-100" : "text-stone-500"
                    }`}
                  >
                    {t.section.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => handleSimulateScan(selected)}
            disabled={isScanning}
            className="flex-1 rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white gap-2 font-medium"
          >
            {isScanning ? "Connecting..." : `Sit at ${selected}`}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
