import React, { useCallback, useEffect, useRef, useState } from "react";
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
import {
  QrCode,
  Camera,
  CameraOff,
  Flashlight,
  FlashlightOff,
  CheckCircle2,
  ArrowRight,
  Loader2,
  ScanLine,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface ScanQrDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ScannerState = "idle" | "starting" | "scanning" | "denied" | "unsupported" | "error";

/** Extract a table number (e.g. "T-04") from a scanned QR payload. */
function extractTableNumber(raw: string): string | null {
  const text = raw.trim();
  // Full URL like https://.../table/T-04
  const urlMatch = text.match(/\/table\/([A-Za-z0-9-]+)/i);
  if (urlMatch) {
    const candidate = urlMatch[1].toUpperCase();
    if (RESTAURANT_TABLES.some((t) => t.tableNumber === candidate)) return candidate;
  }
  // Bare table code like "T-04" or "T04"
  const bare = text.toUpperCase().replace(/\s+/g, "");
  const bareMatch = bare.match(/^T-?(\d{1,2})$/);
  if (bareMatch) {
    const num = parseInt(bareMatch[1], 10);
    const candidate = `T-${num < 10 ? "0" + num : num}`;
    if (RESTAURANT_TABLES.some((t) => t.tableNumber === candidate)) return candidate;
  }
  // Any T-xx pattern anywhere in the payload
  const anywhere = text.toUpperCase().match(/T-(\d{1,2})/);
  if (anywhere) {
    const num = parseInt(anywhere[1], 10);
    const candidate = `T-${num < 10 ? "0" + num : num}`;
    if (RESTAURANT_TABLES.some((t) => t.tableNumber === candidate)) return candidate;
  }
  return null;
}

export const ScanQrDialog: React.FC<ScanQrDialogProps> = ({ open, onOpenChange }) => {
  const { setSelectedTable, setOrderType } = useRestaurant();
  const navigate = useNavigate();
  const scannerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const handledRef = useRef(false);
  const [state, setState] = useState<ScannerState>("idle");
  const [torchOn, setTorchOn] = useState(false);
  const [selected, setSelected] = useState<string>("T-04");
  const [showManual, setShowManual] = useState(false);

  const connectToTable = useCallback(
    (tableNum: string) => {
      setSelectedTable(tableNum);
      setOrderType("dine-in");
      onOpenChange(false);
      toast.success(`Connected to Table ${tableNum}!`, {
        description: "Your orders and waiter requests are now synced with this table.",
      });
      navigate(`/table/${tableNum}`);
    },
    [navigate, onOpenChange, setOrderType, setSelectedTable],
  );

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    if (scanner) {
      try {
        await scanner.stop();
      } catch {
        /* already stopped */
      }
      try {
        scanner.clear();
      } catch {
        /* nothing to clear */
      }
      scannerRef.current = null;
    }
  }, []);

  const startScanner = useCallback(async () => {
    if (!containerRef.current) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("starting");
    handledRef.current = false;
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("urban-qr-reader");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1,
          disableFlip: false,
        },
        (decodedText: string) => {
          if (handledRef.current) return;
          const tableNum = extractTableNumber(decodedText);
          if (tableNum) {
            handledRef.current = true;
            void stopScanner();
            connectToTable(tableNum);
          } else {
            toast.error("That QR isn't an Urban Delights table code. Try the stand on your table.");
          }
        },
        () => {
          /* per-frame decode failures are normal while scanning */
        },
      );
      setState("scanning");
    } catch (err: any) {
      const name = err?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setState("denied");
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setState("error");
      } else {
        setState("error");
      }
    }
  }, [connectToTable, stopScanner]);

  // Start camera when the dialog opens; always stop it when it closes.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => void startScanner(), 350);
      return () => clearTimeout(t);
    }
    void stopScanner();
    setState("idle");
    setTorchOn(false);
    setShowManual(false);
  }, [open, startScanner, stopScanner]);

  const toggleTorch = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      await scanner.applyVideoConstraints({ advanced: [{ torch: !torchOn }] });
      setTorchOn((v) => !v);
    } catch {
      toast.error("Torch isn't supported on this camera.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-[#FFFDF9] border-kesari-200 max-h-[92dvh] overflow-y-auto">
        <DialogHeader className="text-left">
          <div className="w-12 h-12 rounded-2xl bg-kesari-100 flex items-center justify-center text-kesari-600 mb-2">
            <QrCode className="w-6 h-6" />
          </div>
          <DialogTitle className="font-serif text-2xl text-kesari-900">
            Scan Table QR
          </DialogTitle>
          <DialogDescription className="text-kesari-800/80">
            Point your camera at the QR stand on your table. The square frame will
            catch the code and open the menu for your table.
          </DialogDescription>
        </DialogHeader>

        {/* Camera viewport with square scan frame */}
        <div className="relative my-2 rounded-3xl overflow-hidden bg-stone-950 border border-kesari-400/30">
          <div className="relative aspect-square w-full">
            {/* html5-qrcode renders the live video into this element */}
            <div id="urban-qr-reader" ref={containerRef} className="absolute inset-0 [&_video]:!w-full [&_video]:!h-full [&_video]:object-cover" />

            {/* Square viewfinder overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-[240px] h-[240px] max-w-[70%] aspect-square">
                <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-kesari-400 rounded-tl-2xl" />
                <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-kesari-400 rounded-tr-2xl" />
                <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-kesari-400 rounded-bl-2xl" />
                <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-kesari-400 rounded-br-2xl" />
                {state === "scanning" && (
                  <div className="absolute left-3 right-3 top-1/2 h-0.5 bg-kesari-400/90 shadow-[0_0_12px_rgba(224,90,16,0.9)] animate-pulse" />
                )}
              </div>
            </div>

            {/* State overlays */}
            {(state === "idle" || state === "starting") && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white bg-stone-950/70">
                <Loader2 className="w-8 h-8 text-kesari-400 animate-spin" />
                <span className="text-xs text-stone-300">Starting camera…</span>
              </div>
            )}

            {state === "denied" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white bg-stone-950/85 px-6 text-center">
                <CameraOff className="w-10 h-10 text-red-400" />
                <p className="text-sm font-semibold">Camera access blocked</p>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Allow camera permission in your browser settings, or pick your
                  table manually below.
                </p>
              </div>
            )}

            {state === "unsupported" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white bg-stone-950/85 px-6 text-center">
                <CameraOff className="w-10 h-10 text-amber-400" />
                <p className="text-sm font-semibold">Camera not available here</p>
                <p className="text-xs text-stone-300 leading-relaxed">
                  This browser or connection can't open the camera (it needs HTTPS).
                  Pick your table manually below.
                </p>
              </div>
            )}

            {state === "error" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white bg-stone-950/85 px-6 text-center">
                <CameraOff className="w-10 h-10 text-red-400" />
                <p className="text-sm font-semibold">Couldn't open the camera</p>
                <p className="text-xs text-stone-300 leading-relaxed">
                  No camera was found or it's busy in another app. Pick your table
                  manually below.
                </p>
              </div>
            )}
          </div>

          {/* Bottom controls */}
          <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-2 px-3">
            {state === "scanning" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur text-white text-[11px] font-semibold">
                <ScanLine className="w-3.5 h-3.5 text-kesari-400 animate-pulse" />
                Align the QR inside the square…
              </span>
            )}
            {(state === "denied" || state === "unsupported" || state === "error") && (
              <Button
                size="sm"
                onClick={() => void startScanner()}
                className="rounded-full bg-kesari-500 hover:bg-kesari-600 text-white text-xs font-semibold gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" /> Try camera again
              </Button>
            )}
            {state === "scanning" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void toggleTorch()}
                className="rounded-full bg-black/60 backdrop-blur border-white/30 text-white hover:bg-black/80 text-xs font-semibold gap-1.5"
              >
                {torchOn ? <FlashlightOff className="w-3.5 h-3.5" /> : <Flashlight className="w-3.5 h-3.5" />}
                {torchOn ? "Torch off" : "Torch"}
              </Button>
            )}
          </div>
        </div>

        {/* Manual fallback */}
        {!showManual ? (
          <button
            type="button"
            onClick={() => setShowManual(true)}
            className="text-xs font-semibold text-kesari-600 hover:text-kesari-700 underline underline-offset-2 self-center"
          >
            Camera not working? Pick your table manually
          </button>
        ) : (
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-kesari-900 flex items-center justify-between">
              <span>Select Your Table (12 Tables)</span>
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
            <Button
              type="button"
              onClick={() => connectToTable(selected)}
              className="w-full rounded-xl bg-kesari-500 hover:bg-kesari-600 text-white gap-2 font-medium"
            >
              <CheckCircle2 className="w-4 h-4" />
              Sit at {selected} & open menu
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-xl"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
