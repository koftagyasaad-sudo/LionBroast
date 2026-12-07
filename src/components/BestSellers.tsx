"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ChevronDown, Drumstick, Flame, Plus } from "lucide-react";
import { useApp } from "@/store/app-store";
import { toCartItem } from "@/lib/cart";
import { stripEmoji } from "@/lib/text";
import { parseSizes } from "@/lib/sizes";
import { pickBestItems } from "@/lib/best-picks";
import SectionHead from "@/components/SectionHead";
import Reveal from "@/components/motion/Reveal";
import Tilt from "@/components/motion/Tilt";

interface BestSellersProps {
  categories?: any[];
  items?: any[];
  data?: any[];
  expanded?: boolean;
  /** the `bestItemIds` setting from the dashboard (empty = first four items, as before) */
  bestIds?: unknown;
}

export default function BestSellers({ categories = [], items = [], data = [], expanded = false, bestIds }: BestSellersProps) {
  const [more, setMore] = useState(expanded);
  const [spicy, setSpicy] = useState<Record<string, boolean>>({});
  const addItem = useApp((s) => s.addItem);

  const safeCats = Array.isArray(categories) ? categories : [];
  const safeItems =
    Array.isArray(items) && items.length > 0
      ? items
      : Array.isArray(data) && data.length > 0
        ? data
        : safeCats.flatMap((c) => (Array.isArray(c?.items) ? c.items : []));

  const displayItems = pickBestItems(safeItems, bestIds);
  if (displayItems.length === 0) return null;

  const handleAdd = (item: any) => {
    const sizes = parseSizes(item.sizes);
    const first = sizes[0];
    addItem(
      first
        ? toCartItem(item, { unitPrice: first.price, sizeId: first.name, sizeLabel: first.name, flavor: item.spicyOption ? (spicy[item.id] ? "spicy" : "original") : null })
        : toCartItem(item, { flavor: item.spicyOption ? (spicy[item.id] ? "spicy" : "original") : null }),
      1,
    );
  };

  return (
    <section className="px-3 py-12 md:px-6" dir="rtl">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionHead
            icon={<Flame className="size-3.5" strokeWidth={2} />}
            kicker="الأكثر طلباً ومبيعاً في دسوق"
            title="اختيارات الأسود المفضلة"
          />
          <Link href="/menu" className="btn btn-glass btn-sm">
            عرض كل المنيو
            <ArrowLeft className="size-3.5" strokeWidth={2} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {displayItems.map((item, idx) => {
            const name = stripEmoji(item.nameAr || item.name || "وجبة بروست");
            const desc = stripEmoji(item.descriptionAr || item.description || "");
            const itemSizes = parseSizes(item.sizes);
            const price = Number(itemSizes[0]?.price ?? item.price ?? 0);
            const img = item.imageUrl || item.image || "";

            return (
              <Reveal key={item.id || idx} delay={idx * 0.08} className={`h-full ${!more && idx > 0 ? (idx === 1 ? "hidden sm:block" : "hidden lg:block") : ""}`}>
                <Tilt className="h-full" max={5}>
                  <article className="glass card-lift group flex h-full flex-col justify-between rounded-[1.75rem] p-3">
                    <div>
                      <Link href={`/menu?i=${item.id}`} aria-label={name} className="block">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-brand-100 to-white dark:from-brand-700/30 dark:to-surface-2">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt={name}
                            className="size-full object-cover transition duration-700 group-hover:scale-110"
                          />
                        ) : (
                          <div className="grid size-full place-items-center text-brand-500/60">
                            <Drumstick className="size-14" strokeWidth={1.25} />
                          </div>
                        )}
                        {item.badge && (
                          <span className="glass absolute end-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold text-brand-700">
                            {stripEmoji(item.badge)}
                          </span>
                        )}
                      </div>
                      </Link>

                      <div className="px-2 pt-4">
                        <Link href={`/menu?i=${item.id}`}><h3 className="text-base font-extrabold leading-snug">{name}</h3></Link>
                        {desc && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-2">{desc}</p>}
                        {item.spicyOption && (
                          <div className="mt-3 inline-flex rounded-full bg-ink/5 p-1 text-[11px] font-extrabold">
                            {[
                              { v: false, label: "عادي" },
                              { v: true, label: "سبايسي 🌶" },
                            ].map((o) => (
                              <button
                                key={o.label}
                                onClick={() => setSpicy((m) => ({ ...m, [item.id]: o.v }))}
                                className={`rounded-full px-3 py-1 transition ${Boolean(spicy[item.id]) === o.v ? (o.v ? "bg-red-500 text-white" : "bg-brand-500 text-white") : "text-ink-2"}`}
                              >
                                {o.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between px-2 pb-1.5">
                      <div>
                        <span className="text-xl font-extrabold text-brand-600">{price}</span>
                        <span className="me-1 ms-1 text-[11px] font-semibold text-ink-2">ج.م</span>
                      </div>
                      <button onClick={() => handleAdd(item)} className="btn btn-primary btn-sm">
                        <Plus className="size-3.5" strokeWidth={2.25} />
                        أضف
                      </button>
                    </div>
                  </article>
                </Tilt>
              </Reveal>
            );
          })}
        </div>

        {displayItems.length > 1 && (
          <div className="mt-6 flex justify-center lg:hidden">
            <button onClick={() => setMore((v) => !v)} className="btn btn-glass btn-md">
              {more ? "عرض أقل" : `عرض المزيد (${displayItems.length - 1})`}
              <ChevronDown className={`size-4 transition ${more ? "rotate-180" : ""}`} strokeWidth={2} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
