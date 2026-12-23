"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Drumstick, Minus, PencilLine, Plus, Trash2, UtensilsCrossed, X } from "lucide-react";
import { cartCount, cartSubtotal, useApp } from "@/store/app-store";
import { useMounted } from "@/lib/hooks";
import { stripEmoji } from "@/lib/text";
import { imgAt } from "@/lib/img-width";
import BagIcon from "@/components/BagIcon";
import StoreNotice from "@/components/StoreNotice";
import type { AddOn } from "@/lib/add-ons";

/** Slide-in cart. Reads the real store shape (unitPrice / qty / key). */
export default function CartDrawer({ hours, addOns = [] }: { hours?: unknown; addOns?: AddOn[] }) {
  const addItem = useApp((s) => s.addItem);
  const mounted = useMounted();
  const open = useApp((s) => s.cartOpen);
  const setOpen = useApp((s) => s.setCartOpen);
  const cart = useApp((s) => s.cart);
  const setQty = useApp((s) => s.setQty);
  const removeItem = useApp((s) => s.removeItem);
  const setNote = useApp((s) => s.setNote);
  const clearCart = useApp((s) => s.clearCart);

  const items = mounted ? cart : [];
  const subtotal = cartSubtotal(items);
  const inCart = new Set(items.map((i) => i.id));
  const offers = items.length > 0 ? addOns.filter((a) => !inCart.has(a.id)).slice(0, 6) : [];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[70] bg-[#2a1203]/40 backdrop-blur-sm"
          />
          <motion.aside
            key="drawer"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 260 }}
            className="glass-strong fixed inset-y-2 start-2 z-[71] flex w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-[2rem]"
            dir="rtl"
            role="dialog"
            aria-label="سلة الطلبات"
          >
            <div className="flex items-center justify-between border-b border-line p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_10px_22px_-10px_rgba(234,88,12,.9)]">
                  <BagIcon className="size-6" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold">شنطة طلبك</h3>
                  <p className="text-xs text-ink-2">{cartCount(items)} قطعة</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="icon-btn" aria-label="إغلاق">
                <X className="size-[18px]" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="space-y-3 py-20 text-center">
                  <span className="mx-auto grid size-20 place-items-center rounded-[1.75rem] bg-brand-500/10 text-brand-600">
                    <BagIcon className="size-10" />
                  </span>
                  <p className="text-base font-extrabold">السلة فاضية</p>
                  <p className="text-xs text-ink-2">اختار وجباتك من المنيو وهنجهزها لك سخنة.</p>
                  <Link href="/menu" onClick={() => setOpen(false)} className="btn btn-primary btn-md mt-2">
                    تصفح المنيو
                  </Link>
                </div>
              ) : (
                items.map((it) => (
                  <div key={it.key} className="rounded-3xl border border-line bg-surface/70 p-3">
                  <div className="flex items-center gap-3">
                    <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-100/70 dark:bg-brand-700/20">
                      {it.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={imgAt(it.image, 640)} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <Drumstick className="size-6 text-brand-500/70" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-extrabold">{stripEmoji(it.nameAr)}</h4>
                      {(it.sizeLabel || it.flavor) && (
                        <p className="truncate text-[11px] text-ink-2">
                          {[it.sizeLabel, it.flavor === "spicy" ? "سبايسي" : it.flavor === "original" ? "عادي" : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      <div className="mt-1 text-sm font-extrabold text-brand-600">
                        {Math.round(it.unitPrice * it.qty * 100) / 100} ج.م
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="glass inline-flex items-center gap-1 rounded-full p-1">
                        <button
                          onClick={() => setQty(it.key, it.qty - 1)}
                          className="grid size-7 place-items-center rounded-full hover:bg-brand-500/15"
                          aria-label="إنقاص"
                        >
                          <Minus className="size-3.5" strokeWidth={2} />
                        </button>
                        <span className="w-5 text-center text-xs font-extrabold">{it.qty}</span>
                        <button
                          onClick={() => setQty(it.key, it.qty + 1)}
                          className="grid size-7 place-items-center rounded-full bg-brand-500 text-white"
                          aria-label="زيادة"
                        >
                          <Plus className="size-3.5" strokeWidth={2} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(it.key)}
                        className="text-ink-2 transition hover:text-red-500"
                        aria-label="حذف"
                      >
                        <Trash2 className="size-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                  <label className="mt-2.5 flex items-center gap-2 rounded-2xl border border-line bg-surface-2/70 px-3 focus-within:border-brand-500">
                    <PencilLine className="size-3.5 shrink-0 text-brand-600" strokeWidth={1.9} />
                    <input
                      value={it.note ?? ""}
                      onChange={(e) => setNote(it.key, e.target.value)}
                      maxLength={120}
                      placeholder="ملحوظة على الصنف ده (مثال: من غير بصل)"
                      className="min-w-0 flex-1 bg-transparent py-2 text-xs font-semibold outline-none placeholder:text-ink-2/60"
                    />
                  </label>
                  </div>
                ))
              )}
              {offers.length > 0 && (
                <div className="pt-1">
                  <p className="mb-2 text-xs font-extrabold text-ink-2">كمّل وجبتك</p>
                  <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1">
                    {offers.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => addItem({ key: a.id, id: a.id, nameAr: a.nameAr, nameEn: a.nameEn, image: a.image, unitPrice: a.price, flavor: null, sizeLabel: null }, 1)}
                        className="flex w-28 shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface text-start transition hover:border-brand-500"
                      >
                        <span className="grid h-16 w-full place-items-center overflow-hidden bg-brand-100/70 dark:bg-brand-700/20">
                          {a.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={a.image} alt="" loading="lazy" className="size-full object-cover" />
                          ) : (
                            <Drumstick className="size-5 text-brand-500/70" strokeWidth={1.5} />
                          )}
                        </span>
                        <span className="line-clamp-1 px-2 pt-1.5 text-[11px] font-extrabold">{stripEmoji(a.nameAr)}</span>
                        <span className="flex items-center justify-between px-2 pb-1.5 text-[11px] font-extrabold text-brand-600">
                          {a.price} ج.م
                          <Plus className="size-4 rounded-full bg-brand-500 p-0.5 text-white" strokeWidth={3} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="space-y-4 border-t border-line p-5">
                <StoreNotice hours={hours} />
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-ink-2">
                    <span>قيمة الوجبات</span>
                    <span className="font-bold text-ink">{subtotal} ج.م</span>
                  </div>
                  <div className="flex justify-between text-xs text-ink-2">
                    <span>التوصيل والخصم</span>
                    <span>يُحسبان في الخطوة التالية</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-primary btn-lg flex-1">
                    إتمام الطلب
                    <ArrowLeft className="size-4" strokeWidth={2} />
                  </Link>
                  <Link href="/menu" onClick={() => setOpen(false)} className="btn btn-glass btn-md shrink-0 !px-3.5 text-xs">
                    <UtensilsCrossed className="size-3.5 text-brand-600" strokeWidth={2} />
                    نسيت تضيف حاجة؟
                  </Link>
                </div>
                <button onClick={clearCart} className="mx-auto block text-xs font-bold text-ink-2 transition hover:text-red-500">
                  تفريغ السلة
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
