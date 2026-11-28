"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Minus, ShoppingBag, Flame, Sparkles, Drumstick } from "lucide-react";
import { useApp } from "@/store/app-store";

interface ItemDialogProps {
  item?: any;
  open?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
}

export default function ItemDialog(props: ItemDialogProps) {
  const app = useApp() as any;

  const item = props.item || app.dialogItem || app.selectedItem || null;
  const isOpen = props.open ?? props.isOpen ?? Boolean(item && (app.isDialogOpen ?? true));
  const handleClose = props.onClose || app.closeDialog || (() => {});
  const addToCart = app.addToCart || app.addItem || (() => {});
  const setCartOpen = app.setCartOpen || app.openCart || (() => {});

  const [flavor, setFlavor] = useState<"original" | "spicy">("original");
  const [sizeId, setSizeId] = useState<string | number | null>(null);
  const [qty, setQty] = useState(1);

  // استخدام الاختيار الآمن لمنع خطأ 'item.sizes is possibly undefined' نهائياً
  useEffect(() => {
    if (item) {
      setFlavor("original");
      setSizeId(item.sizes?.[0]?.id ?? null);
      setQty(1);
    }
  }, [item]);

  if (!isOpen || !item) return null;

  const safeSizes: any[] = Array.isArray(item.sizes) ? item.sizes : [];
  const selectedSize = safeSizes.find((s) => String(s.id) === String(sizeId)) || safeSizes[0];
  const basePrice = Number(selectedSize?.price ?? item.price ?? 0);
  const totalPrice = basePrice * qty;

  const handleAddToCart = () => {
    addToCart({
      id: String(item.id) + (selectedSize ? `-${selectedSize.id}` : "") + `-${flavor}`,
      itemId: String(item.id),
      nameAr: item.nameAr || item.name || "وجبة بروست",
      nameEn: item.nameEn || item.nameAr || "Broast Meal",
      price: basePrice,
      flavor,
      sizeName: selectedSize?.nameAr || selectedSize?.name,
      quantity: qty,
      imageUrl: item.imageUrl || item.image || "",
    });
    handleClose();
    setCartOpen(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ type: "spring", damping: 25, stiffness: 260 }}
          className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-lg flex flex-col max-h-[90vh]"
        >
          {/* Header Image */}
          <div className="relative h-48 w-full bg-bg flex items-center justify-center border-b border-line overflow-hidden">
            {item.imageUrl || item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.imageUrl || item.image}
                alt={item.nameAr || item.name}
                className="size-full object-cover"
              />
            ) : (
              <Drumstick className="size-14 text-brand-500/60" strokeWidth={1.25} />
            )}
            <button
              onClick={handleClose}
              className="absolute top-4 left-4 grid size-9 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 transition cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Details & Options */}
          <div className="p-6 space-y-6 overflow-y-auto flex-1">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-black text-ink">{item.nameAr || item.name}</h3>
                <span className="text-xl font-black text-brand-600">{basePrice} ج.م</span>
              </div>
              {item.descriptionAr && (
                <p className="mt-2 text-xs text-ink-2 leading-relaxed">{item.descriptionAr}</p>
              )}
            </div>

            {/* Flavor Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-2 block">اختر النكهة:</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFlavor("original")}
                  className={`flex items-center justify-center gap-2 rounded-2xl border p-3 text-xs font-black transition cursor-pointer ${
                    flavor === "original"
                      ? "border-brand-500 bg-brand-500/20 text-brand-600 shadow-md"
                      : "border-line bg-bg text-ink-2 hover:border-line"
                  }`}
                >
                  <Sparkles className="size-4" />
                  <span>عادي (أصلي)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlavor("spicy")}
                  className={`flex items-center justify-center gap-2 rounded-2xl border p-3 text-xs font-black transition cursor-pointer ${
                    flavor === "spicy"
                      ? "border-red-500 bg-red-500/20 text-red-400 shadow-md"
                      : "border-line bg-bg text-ink-2 hover:border-line"
                  }`}
                >
                  <Flame className="size-4 text-red-500" />
                  <span>حار (سبايسي )</span>
                </button>
              </div>
            </div>

            {/* Sizes Selection */}
            {safeSizes.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-ink-2 block">اختر الحجم:</label>
                <div className="grid grid-cols-2 gap-3">
                  {safeSizes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSizeId(s.id)}
                      className={`flex items-center justify-between rounded-2xl border p-3 text-xs font-bold transition cursor-pointer ${
                        String(s.id) === String(sizeId)
                          ? "border-amber-500 bg-amber-500/20 text-brand-600 shadow-md"
                          : "border-line bg-bg text-ink-2 hover:border-line"
                      }`}
                    >
                      <span>{s.nameAr || s.name}</span>
                      <span className="font-black text-brand-600">{s.price} ج.م</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center justify-between pt-2 border-t border-line">
              <span className="text-xs font-bold text-ink-2">الكمية:</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="grid size-9 place-items-center rounded-xl bg-brand-500/10 hover:bg-brand-500/15 text-ink transition cursor-pointer"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-8 text-center text-base font-black text-ink">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="grid size-9 place-items-center rounded-xl bg-brand-500 hover:bg-brand-600 text-white transition cursor-pointer shadow-md"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="p-6 border-t border-line bg-bg flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] text-ink-2 block font-bold">السعر الإجمالي:</span>
              <span className="text-2xl font-black text-brand-600">{totalPrice} <span className="text-xs">ج.م</span></span>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="flex items-center gap-2 rounded-2xl bg-brand-500 hover:bg-brand-600 active:scale-95 px-8 py-3.5 text-sm font-black text-white shadow-xl glow-brand transition cursor-pointer"
            >
              <ShoppingBag className="size-4" />
              <span>أضف للطلب</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
