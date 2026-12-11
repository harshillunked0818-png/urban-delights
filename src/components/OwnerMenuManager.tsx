"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRestaurant } from "@/context/RestaurantContext";
import { MENU_CATEGORIES, type MenuItem } from "@/data/restaurantData";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  MENU_CATEGORIES.filter((c) => c.id !== "all").map((c) => [c.id, c.label]),
);

const inr = (n: number) => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

interface DishDraft {
  name: string;
  hindiName: string;
  category: string;
  price: string;
  description: string;
  image: string;
  isVeg: boolean;
  isJainAvailable: boolean;
  spiceLevel: string;
  isChefSpecial: boolean;
  isBestSeller: boolean;
  prepTimeMinutes: string;
  calories: string;
  tags: string;
  status: string;
}

const EMPTY_DRAFT: DishDraft = {
  name: "",
  hindiName: "",
  category: "specials",
  price: "",
  description: "",
  image: "",
  isVeg: true,
  isJainAvailable: false,
  spiceLevel: "1",
  isChefSpecial: false,
  isBestSeller: false,
  prepTimeMinutes: "10",
  calories: "",
  tags: "",
  status: "available",
};

function draftFromItem(item: MenuItem): DishDraft {
  return {
    name: item.name ?? "",
    hindiName: item.hindiName ?? "",
    category: item.category ?? "specials",
    price: String(item.price ?? ""),
    description: item.description ?? "",
    image: item.image ?? "",
    isVeg: item.isVeg ?? true,
    isJainAvailable: item.isJainAvailable ?? false,
    spiceLevel: String(item.spiceLevel ?? 1),
    isChefSpecial: item.isChefSpecial ?? false,
    isBestSeller: item.isBestSeller ?? false,
    prepTimeMinutes: String(item.prepTimeMinutes ?? 10),
    calories: item.calories != null ? String(item.calories) : "",
    tags: (item.tags ?? []).join(", "),
    status: item.status ?? "available",
  };
}

function payloadFromDraft(d: DishDraft): Partial<MenuItem> {
  const price = Number(d.price);
  const prep = Number(d.prepTimeMinutes);
  const calories = d.calories.trim() === "" ? null : Number(d.calories);
  return {
    name: d.name.trim(),
    hindiName: d.hindiName.trim() || undefined,
    category: d.category as MenuItem["category"],
    price,
    description: d.description.trim(),
    image: d.image.trim(),
    isVeg: d.isVeg,
    isJainAvailable: d.isJainAvailable,
    spiceLevel: (Number(d.spiceLevel) as 1 | 2 | 3) || 1,
    isChefSpecial: d.isChefSpecial,
    isBestSeller: d.isBestSeller,
    prepTimeMinutes: Number.isFinite(prep) && prep > 0 ? prep : 10,
    calories: calories != null && Number.isFinite(calories) ? calories : undefined,
    tags: d.tags.split(",").map((t) => t.trim()).filter(Boolean),
    status: d.status as MenuItem["status"],
  };
}

export const OwnerMenuManager: React.FC = () => {
  const {
    ownerMenuItems,
    refreshOwnerMenu,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
  } = useRestaurant();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DishDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    refreshOwnerMenu();
  }, [refreshOwnerMenu]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ownerMenuItems.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (statusFilter !== "all" && (item.status ?? "available") !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.hindiName ?? "").toLowerCase().includes(q)
      );
    });
  }, [ownerMenuItems, search, categoryFilter, statusFilter]);

  const availableCount = ownerMenuItems.filter((i) => (i.status ?? "available") === "available").length;
  const hiddenCount = ownerMenuItems.length - availableCount;

  const openAdd = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setEditorOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setDraft(draftFromItem(item));
    setEditorOpen(true);
  };

  const handleImageFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file (PNG, JPEG or WebP).");
      return;
    }
    if (file.size > 1_500_000) {
      toast.error("That image is too large (max ~1.5 MB). Please use a smaller one.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((d) => ({ ...d, image: String(reader.result ?? "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!draft.name.trim()) {
      toast.error("Dish name is required.");
      return;
    }
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Enter a valid price greater than ₹0.");
      return;
    }
    setSaving(true);
    try {
      const payload = payloadFromDraft(draft);
      if (editingId) {
        await updateMenuItem(editingId, payload);
        toast.success(`"${payload.name}" updated`);
      } else {
        await createMenuItem(payload);
      }
      setEditorOpen(false);
    } catch (e: any) {
      toast.error(e?.message || "Could not save the dish. Are you signed in?");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: MenuItem) => {
    const next = (item.status ?? "available") === "available" ? "hidden" : "available";
    setBusyId(item.id);
    try {
      await updateMenuItem(item.id, { status: next as MenuItem["status"] });
      toast.success(
        next === "available"
          ? `"${item.name}" is now available on the menu`
          : `"${item.name}" hidden from customers (temporarily removed)`,
      );
    } catch (e: any) {
      toast.error(e?.message || "Could not update availability. Are you signed in?");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMenuItem(deleteTarget.id);
      setDeleteTarget(null);
    } catch (e: any) {
      toast.error(e?.message || "Could not delete the dish. Are you signed in?");
    } finally {
      setDeleting(false);
    }
  };

  const set = (patch: Partial<DishDraft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-kesari-900 flex items-center gap-2">
            <UtensilsCrossed className="w-6 h-6 text-kesari-600" />
            Menu Manager
          </h2>
          <p className="text-sm text-stone-500 mt-1 max-w-xl">
            Everything customers see on the menu lives here. Toggle a dish off to hide it
            temporarily, edit it anytime, or delete it forever. Changes appear on the
            customer menu right away.
          </p>
        </div>
        <Button
          onClick={openAdd}
          className="rounded-2xl bg-kesari-600 hover:bg-kesari-700 text-white font-bold gap-2 shadow-lg shadow-kesari-500/25"
        >
          <Plus className="w-4 h-4" /> Add New Dish
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-kesari-100 rounded-3xl shadow-sm">
          <CardContent className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-stone-400 font-bold">Total dishes</div>
            <div className="font-serif text-2xl font-bold text-stone-900">{ownerMenuItems.length}</div>
          </CardContent>
        </Card>
        <Card className="border-emerald-100 rounded-3xl shadow-sm">
          <CardContent className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-emerald-600 font-bold">Available</div>
            <div className="font-serif text-2xl font-bold text-emerald-700">{availableCount}</div>
          </CardContent>
        </Card>
        <Card className="border-amber-100 rounded-3xl shadow-sm">
          <CardContent className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-amber-600 font-bold">Hidden</div>
            <div className="font-serif text-2xl font-bold text-amber-700">{hiddenCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes…"
            className="pl-10 rounded-2xl border-kesari-200 bg-white"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="sm:w-52 rounded-2xl border-kesari-200 bg-white">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {MENU_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-44 rounded-2xl border-kesari-200 bg-white">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="hidden">Hidden</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Dish list */}
      {ownerMenuItems.length === 0 ? (
        <Card className="border-dashed border-kesari-200 rounded-3xl">
          <CardContent className="p-10 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-kesari-50 flex items-center justify-center text-kesari-500 mb-3">
              <UtensilsCrossed className="w-8 h-8" />
            </div>
            <p className="font-serif font-bold text-stone-800">No dishes yet</p>
            <p className="text-sm text-stone-500 mt-1">
              Tap “Add New Dish” to put your first dish on the menu.
            </p>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-kesari-100 rounded-3xl">
          <CardContent className="p-10 text-center text-sm text-stone-500">
            No dishes match your filters.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isAvailable = (item.status ?? "available") === "available";
            return (
              <Card
                key={item.id}
                className={`border rounded-3xl shadow-sm overflow-hidden ${
                  isAvailable ? "border-kesari-100" : "border-stone-200 opacity-80"
                }`}
              >
                <div className="relative h-36 bg-stone-100">
                  {item.image ? (
                    <img src={item.image} alt={item.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-300">
                      <UtensilsCrossed className="w-10 h-10" />
                    </div>
                  )}
                  <Badge
                    className={`absolute top-3 left-3 text-[11px] font-bold border-0 shadow ${
                      isAvailable ? "bg-emerald-600 text-white" : "bg-stone-700 text-white"
                    }`}
                  >
                    {isAvailable ? "Available" : "Hidden"}
                  </Badge>
                  {item.isChefSpecial && (
                    <Badge className="absolute top-3 right-3 bg-kesari-500 text-white text-[11px] font-bold border-0 shadow">
                      Chef's Signature
                    </Badge>
                  )}
                </div>
                <CardContent className="p-4 space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif font-bold text-stone-900 leading-tight">{item.name}</h3>
                      <span className="font-serif font-bold text-kesari-700 whitespace-nowrap">{inr(item.price)}</span>
                    </div>
                    {item.hindiName && (
                      <p className="text-[11px] text-kesari-600 font-serif italic">{item.hindiName}</p>
                    )}
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">{item.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <Badge variant="outline" className="text-[10px] border-kesari-200 text-kesari-700">
                        {CATEGORY_LABELS[item.category] ?? item.category}
                      </Badge>
                      {item.isBestSeller && (
                        <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-700">
                          Best Seller
                        </Badge>
                      )}
                      {item.isJainAvailable && (
                        <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700">
                          Jain Friendly
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-stone-50 border border-stone-100 px-3 py-2">
                    <span className="text-xs font-semibold text-stone-600 flex items-center gap-1.5">
                      {isAvailable ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-stone-400" />}
                      {isAvailable ? "Visible to customers" : "Hidden from customers"}
                    </span>
                    <Switch
                      checked={isAvailable}
                      disabled={busyId === item.id}
                      onCheckedChange={() => handleToggle(item)}
                      aria-label={isAvailable ? `Hide ${item.name}` : `Show ${item.name}`}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(item)}
                      className="flex-1 rounded-xl border-kesari-200 text-kesari-700 font-semibold gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 font-semibold gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="sm:max-w-[640px] max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#FFFDF9] border-kesari-200">
          <DialogHeader>
            <DialogTitle className="font-serif text-kesari-900">
              {editingId ? "Edit Dish" : "Add New Dish"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update the dish details. Changes go live on the customer menu immediately."
                : "Add a dish with a photo — it will appear on the customer menu right away."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Image */}
            <div className="space-y-1.5">
              <Label>Dish photo</Label>
              <div className="flex items-start gap-3">
                <div className="w-28 h-24 rounded-2xl overflow-hidden bg-stone-100 border border-kesari-100 shrink-0 flex items-center justify-center">
                  {draft.image ? (
                    <img src={draft.image} alt="Dish preview" className="w-full h-full object-cover" />
                  ) : (
                    <UtensilsCrossed className="w-8 h-8 text-stone-300" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => imageInputRef.current?.click()}
                    className="rounded-xl border-kesari-200 text-kesari-700 font-semibold gap-2 w-full sm:w-auto"
                  >
                    <ImagePlus className="w-4 h-4" /> Upload photo
                  </Button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      handleImageFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <Input
                    value={draft.image.startsWith("data:") ? "" : draft.image}
                    onChange={(e) => set({ image: e.target.value })}
                    placeholder="…or paste an https image URL"
                    className="rounded-xl"
                  />
                  {draft.image.startsWith("data:") && (
                    <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                      Photo uploaded
                      <button
                        type="button"
                        onClick={() => set({ image: "" })}
                        className="inline-flex items-center gap-0.5 text-red-500 font-semibold"
                      >
                        <X className="w-3 h-3" /> remove
                      </button>
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Dish name *</Label>
                <Input value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Paneer Butter Masala" className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Hindi name (optional)</Label>
                <Input value={draft.hindiName} onChange={(e) => set({ hindiName: e.target.value })} placeholder="e.g. पनीर बटर मसाला" className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={draft.category} onValueChange={(v) => set({ category: v })}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MENU_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Price (₹) *</Label>
                <Input type="number" min="1" step="1" value={draft.price} onChange={(e) => set({ price: e.target.value })} placeholder="e.g. 240" className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Prep time (minutes)</Label>
                <Input type="number" min="1" value={draft.prepTimeMinutes} onChange={(e) => set({ prepTimeMinutes: e.target.value })} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Calories (optional)</Label>
                <Input type="number" min="0" value={draft.calories} onChange={(e) => set({ calories: e.target.value })} placeholder="e.g. 420" className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Spice level</Label>
                <Select value={draft.spiceLevel} onValueChange={(v) => set({ spiceLevel: v })}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Mild</SelectItem>
                    <SelectItem value="2">Medium</SelectItem>
                    <SelectItem value="3">Spicy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Availability</Label>
                <Select value={draft.status} onValueChange={(v) => set({ status: v })}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available — visible to customers</SelectItem>
                    <SelectItem value="hidden">Hidden — temporarily removed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={draft.description}
                onChange={(e) => set({ description: e.target.value })}
                placeholder="Tell customers what makes this dish special…"
                className="rounded-xl resize-none"
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Tags (comma separated, optional)</Label>
              <Input value={draft.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="e.g. Creamy, Tandoori, Gluten-Free" className="rounded-xl" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "isVeg" as const, label: "Pure Veg" },
                { key: "isJainAvailable" as const, label: "Jain Friendly" },
                { key: "isChefSpecial" as const, label: "Chef's Signature" },
                { key: "isBestSeller" as const, label: "Best Seller" },
              ].map((f) => (
                <div key={f.key} className="flex items-center justify-between rounded-2xl border border-kesari-100 bg-white px-3 py-2.5">
                  <span className="text-xs font-semibold text-stone-700">{f.label}</span>
                  <Switch checked={draft[f.key]} onCheckedChange={(v) => set({ [f.key]: v } as Partial<DishDraft>)} />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)} className="rounded-xl border-kesari-200">
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl bg-kesari-600 hover:bg-kesari-700 text-white font-bold"
            >
              {saving ? "Saving…" : editingId ? "Save Changes" : "Add Dish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-3xl border-kesari-200 bg-[#FFFDF9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-stone-900">
              Delete “{deleteTarget?.name}” forever?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the dish from the menu. Customers will no longer see
              or order it. To take a dish off the menu only for a while, use the
              <b> Hidden</b> toggle instead — that keeps the dish saved here.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep dish</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {deleting ? "Deleting…" : "Delete forever"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
