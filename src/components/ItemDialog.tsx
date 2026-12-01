"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, Minus, Plus, ShoppingBag, Sparkles, X } from "lucide-react";
import { useApp } from "@/store/app-store";
import { toCartItem } from "@/lib/cart";
import { stripEmoji } from "@/lib/text";

/** Options dialog for items that have sizes and/or a spicy variant. */
export default function ItemDialog() {
  const item = useApp((s) => s.dialogItem);
  const close = useApp((s) => s.closeItemDialog);
  const addItem = useApp((s) => s.addItem);

  const [flavor, setFlavor] = useState<"original" | "spicy">("original");
  const [sizeIdx, setSizeIdx] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (item) {
      setFlavor("original");
      setSizeIdx(0);
      setQty(1);
    }
  }, [item]);

  const sizes = item?.sizes ?? [];
  const size = sizes[sizeIdx];
  const unit = Number(size?.price ?? item?.price ?? 0);

  const add = () => {
    if (!item) return;
    addItem(
      toCartItem(item, {
        unitPrice: unit,
        flavor: item.spicyOption ? flavor : null,
        sizeId: size?.name ?? null,
        sizeLabel: size?.name ?? null,
      }),
      qty,
    );
    close();
  };

  return (
    <AnimatePresence>
      {item && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" dir="rtl">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 bg-[#2a1203]/45 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: "spring", damping: 26, stiffness: 260 }}
            className="glass-strong relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[2rem]"
            role="dialog"
            aria-label={stripEmoji(item.nameAr)}
          >
            <div className="relative h-52 w-full shrink-0 bg-gradient-to-br from-brand-200 to-white dark:from-brand-700/40 dark:to-surface-2">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={stripEmoji(item.nameAr)} className="size-full object-cover" />
              ) : (
                <div className="relative grid size-full place-items-center overflow-hidden bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/lion-white.webp" alt="" className="pointer-events-none h-32 w-auto max-w-[60%] object-contain opacity-95" />
                </div>
              )}
              <button onClick={close} className="icon-btn absolute start-4 top-4" aria-label="إغلاق">
                <X className="size-[18px]" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xl font-extrabold">{stripEmoji(item.nameAr)}</h3>
                  <span className="text-xl font-extrabold text-brand-600">{unit} ج.م</span>
                </div>
                {item.descriptionAr && <p className="mt-2 text-xs leading-relaxed text-ink-2">{stripEmoji(item.descriptionAr)}</p>}
              </div>

              {sizes.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-ink-2">اختر الحجم</label>
                  <div className="grid grid-cols-2 gap-3">
                    {sizes.map((s, i) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => setSizeIdx(i)}
                        className={`rounded-2xl border p-3 text-xs font-bold transition ${
                          i === sizeIdx ? "border-brand-500 bg-brand-500/15 text-brand-700" : "border-line bg-surface/70 text-ink-2"
                        }`}
                      >
                        {s.name} · {s.price} ج.م
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {item.spicyOption && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-ink-2">عادي ولا سبايسي؟</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFlavor("original")}
                      className={`flex items-center justify-center gap-2 rounded-2xl border p-3 text-xs font-bold transition ${
                        flavor === "original" ? "border-brand-500 bg-brand-500/15 text-brand-700" : "border-line bg-surface/70 text-ink-2"
                      }`}
                    >
                      <Sparkles className="size-4" strokeWidth={1.75} />
                      عادي
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlavor("spicy")}
                      className={`flex items-center justify-center gap-2 rounded-2xl border p-3 text-xs font-bold transition ${
                        flavor === "spicy" ? "border-red-500 bg-red-500/10 text-red-600" : "border-line bg-surface/70 text-ink-2"
                      }`}
                    >
                      <Flame className="size-4" strokeWidth={1.75} />
                      سبايسي
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 border-t border-line p-5">
              <div className="glass inline-flex items-center gap-1 rounded-full p-1">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-9 place-items-center rounded-full hover:bg-brand-500/15" aria-label="إنقاص">
                  <Minus className="size-4" strokeWidth={2} />
                </button>
                <span className="w-6 text-center text-sm font-extrabold">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(50, q + 1))} className="grid size-9 place-items-center rounded-full bg-brand-500 text-white" aria-label="زيادة">
                  <Plus className="size-4" strokeWidth={2} />
                </button>
              </div>
              <button onClick={add} className="btn btn-primary btn-lg flex-1">
                <ShoppingBag className="size-4" strokeWidth={1.9} />
                أضف للسلة · {Math.round(unit * qty * 100) / 100} ج.م
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
