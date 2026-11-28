"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Baby,
  ChevronDown,
  CirclePlus,
  CookingPot,
  Crown,
  CupSoda,
  Drumstick,
  Layers,
  LayoutGrid,
  Plus,
  Popcorn,
  Sandwich,
  Search,
  Soup,
  Users,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/store/app-store";
import { useDict } from "@/lib/hooks";
import { money } from "@/lib/utils";
import type { MenuItemDTO } from "@/lib/types";

interface MenuExplorerProps {
  categories?: any[];
  items?: any[];
  menuItems?: any[];
}

const PREVIEW = 2;

/** Picks an icon from the category name. */
function catIcon(name: string): LucideIcon {
  const n = name || "";
  if (/ساندو|سندو|sandwich|burger/i.test(n)) return Sandwich;
  if (/أطفال|اطفال|kids/i.test(n)) return Baby;
  if (/ميكس عائلي|mix meal/i.test(n)) return Layers;
  if (/عائلي|family/i.test(n)) return Users;
  if (/ميكس|mix/i.test(n)) return Crown;
  if (/ستربس|استربس|strips/i.test(n)) return Drumstick;
  if (/ريزو|rizo|rice/i.test(n)) return CookingPot;
  if (/فت|fatta/i.test(n)) return Soup;
  if (/بطاطس|fries/i.test(n)) return Popcorn;
  if (/مشروب|drink/i.test(n)) return CupSoda;
  if (/إضاف|اضاف|extra/i.test(n)) return CirclePlus;
  return Drumstick;
}

/** Compact glass row: picture (or brand tile), name, sizes, price and a quick add button. */
function MenuRow({ item }: { item: MenuItemDTO }) {
  const t = useDict();
  const lang = useApp((s) => s.lang);
  const addItem = useApp((s) => s.addItem);
  const openItemDialog = useApp((s) => s.openItemDialog);
  const pushToast = useApp((s) => s.pushToast);
  const sizes = item.sizes ?? [];
  const minPrice = sizes.length ? Math.min(...sizes.map((s) => s.price)) : item.price;
  const needsOptions = item.spicyOption || sizes.length > 0;

  const add = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (needsOptions) return openItemDialog(item);
    addItem(
      { key: item.id, id: item.id, nameAr: item.nameAr, nameEn: item.nameEn || item.nameAr, image: item.image, unitPrice: item.price, flavor: null, sizeLabel: null },
      1,
    );
    pushToast({ title: `${t.cart.added} — ${item.nameAr}`, desc: t.cart.addedSub, tone: "ok" });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => openItemDialog(item)}
      className="glass group flex cursor-pointer items-center gap-3 rounded-[1.6rem] p-2.5 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative size-24 shrink-0 overflow-hidden rounded-[1.2rem] bg-gradient-to-br from-brand-400 to-brand-600 md:size-28">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt={item.nameAr} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-110" />
        ) : (
          <div className="grid size-full place-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/lion-white.webp" alt="" className="size-14 object-contain opacity-90" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 py-1">
        <h3 className="truncate text-sm font-extrabold md:text-base">{item.nameAr}</h3>
        {item.descriptionAr && <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-2">{item.descriptionAr}</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {sizes.length > 1 ? (
              sizes.map((s) => (
                <span key={s.name} className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-extrabold text-brand-700 dark:text-brand-300">
                  {s.name} {s.price}
                </span>
              ))
            ) : (
              <span className="text-base font-extrabold text-brand-600">{money(minPrice, lang)}</span>
            )}
          </div>
          <button onClick={add} disabled={!item.isAvailable} className="icon-btn icon-btn-primary !size-9 shrink-0 disabled:opacity-40" aria-label={`add ${item.nameEn || item.nameAr}`}>
            <Plus className="size-4" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function MenuExplorer({ categories = [], items = [], menuItems = [] }: MenuExplorerProps) {
  const allItems: MenuItemDTO[] = (items.length > 0 ? items : menuItems).filter(Boolean);
  const params = useSearchParams();
  const [activeCat, setActiveCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const listTop = useRef<HTMLDivElement>(null);

  // /menu?c=<id> opens that section directly
  useEffect(() => {
    const c = params?.get("c");
    if (c && categories.some((x: any) => String(x.id) === c)) setActiveCat(c);
  }, [params, categories]);

  const cats = useMemo(
    () =>
      categories
        .map((c: any) => ({ ...c, id: String(c.id), items: allItems.filter((it) => String(it.categoryId) === String(c.id)) }))
        .filter((c: any) => c.items.length > 0),
    [categories, allItems],
  );

  const query = q.trim().toLowerCase();
  const matches = (it: MenuItemDTO) =>
    !query || [it.nameAr, it.nameEn, it.descriptionAr, it.descriptionEn].some((f) => String(f || "").toLowerCase().includes(query));

  const visibleCats = cats
    .filter((c: any) => activeCat === "all" || c.id === activeCat)
    .map((c: any) => ({ ...c, shown: c.items.filter(matches) }))
    .filter((c: any) => c.shown.length > 0);

  const pick = (id: string) => {
    setActiveCat(id);
    requestAnimationFrame(() => listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="space-y-7" dir="rtl">
      {/* title + search */}
      <div className="text-center">
        <span className="eyebrow">
          <UtensilsCrossed className="size-3.5" strokeWidth={2} />
          منيو بروست الأسد
        </span>
        <h1 className="heading mt-3 text-3xl md:text-5xl">اختار قسمك</h1>
      </div>

      <div className="glass-strong relative mx-auto max-w-xl rounded-full">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-brand-600" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث عن وجبة أو صنف..."
          className="w-full rounded-full bg-transparent px-11 py-3.5 text-sm font-bold text-ink outline-none placeholder:text-ink-2"
        />
        {q && (
          <button onClick={() => setQ("")} className="absolute end-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-ink/5" aria-label="مسح">
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* category tiles */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {[{ id: "all", nameAr: "الكل", items: allItems }, ...cats].map((c: any) => {
          const Icon = c.id === "all" ? LayoutGrid : catIcon(`${c.nameAr} ${c.nameEn || ""}`);
          const on = activeCat === c.id;
          return (
            <motion.button
              key={c.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => pick(c.id)}
              className={`relative flex flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[1.4rem] px-2 py-3.5 text-center transition ${
                on ? "bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_14px_30px_-12px_rgba(234,88,12,0.8)]" : "glass text-ink hover:-translate-y-0.5"
              }`}
            >
              <span className={`grid size-10 place-items-center rounded-2xl ${on ? "bg-white/20" : "bg-brand-500/12 text-brand-600"}`}>
                <Icon className="size-5" strokeWidth={1.8} />
              </span>
              <span className="line-clamp-1 text-[11px] font-extrabold md:text-xs">{c.nameAr}</span>
              <span className={`text-[10px] font-bold ${on ? "text-white/80" : "text-ink-2"}`}>{c.items.length} صنف</span>
            </motion.button>
          );
        })}
      </div>

      {/* sections */}
      <div ref={listTop} className="scroll-mt-28 space-y-8">
        <AnimatePresence mode="popLayout">
          {visibleCats.map((c: any) => {
            const Icon = catIcon(`${c.nameAr} ${c.nameEn || ""}`);
            const single = activeCat !== "all" || Boolean(query);
            const open = single || expanded[c.id];
            const list = open ? c.shown : c.shown.slice(0, PREVIEW);
            const more = c.shown.length - PREVIEW;
            return (
              <motion.section
                key={c.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="glass-strong rounded-[2rem] p-3 md:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-3 px-1">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md">
                      <Icon className="size-5" strokeWidth={1.8} />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold md:text-lg">{c.nameAr}</h2>
                      <span className="text-[11px] font-bold text-ink-2">{c.shown.length} صنف</span>
                    </div>
                  </div>
                  {activeCat !== "all" && (
                    <button onClick={() => pick("all")} className="btn btn-glass btn-sm">
                      كل الأقسام
                    </button>
                  )}
                </div>

                <div className="grid gap-2.5 md:grid-cols-2">
                  <AnimatePresence initial={false}>
                    {list.map((it: MenuItemDTO) => (
                      <MenuRow key={it.id} item={it} />
                    ))}
                  </AnimatePresence>
                </div>

                {!single && more > 0 && (
                  <button
                    onClick={() => setExpanded((e) => ({ ...e, [c.id]: !e[c.id] }))}
                    className="mx-auto mt-3 flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-brand-700 transition hover:bg-brand-500/10 dark:text-brand-300"
                  >
                    {open ? "عرض أقل" : `عرض المزيد (${more})`}
                    <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} />
                  </button>
                )}
              </motion.section>
            );
          })}
        </AnimatePresence>

        {visibleCats.length === 0 && (
          <div className="glass rounded-[2rem] p-10 text-center">
            <UtensilsCrossed className="mx-auto size-10 text-brand-500 opacity-40" />
            <p className="mt-3 text-sm font-bold">مفيش أصناف مطابقة</p>
            <p className="mt-1 text-xs text-ink-2">جرّب اسم تاني أو اختار قسم مختلف.</p>
          </div>
        )}
      </div>
    </div>
  );
}
