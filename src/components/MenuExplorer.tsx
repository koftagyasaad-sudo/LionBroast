"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Baby,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  House,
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
import { cartCount, useApp } from "@/store/app-store";
import BagIcon from "@/components/BagIcon";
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

/** Menu card: picture on top (or the lion on orange), name, sizes / price and a round add button. */
function MenuCard({ item }: { item: MenuItemDTO }) {
  const lang = useApp((s) => s.lang);
  const addItem = useApp((s) => s.addItem);
  const openItemDialog = useApp((s) => s.openItemDialog);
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
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      id={`item-${item.id}`}
      onClick={() => openItemDialog(item)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[1.6rem] border border-white/60 bg-surface/80 shadow-[0_10px_30px_-18px_rgba(120,45,0,.45)] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(234,88,12,.55)] dark:border-white/10"
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt={item.nameAr} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-110" />
        ) : (
          <div className="relative grid size-full place-items-center">
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,.35),transparent_55%)]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/lion-white.webp" alt="" className="relative size-[55%] object-contain opacity-95 drop-shadow-[0_8px_14px_rgba(80,25,0,.35)]" />
          </div>
        )}
        {sizes.length > 1 && (
          <span className="absolute start-2 top-2 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-extrabold text-white backdrop-blur">
            {sizes.length} أحجام
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 pb-3.5">
        <h3 className="line-clamp-2 text-[13px] font-extrabold leading-snug md:text-sm">{item.nameAr}</h3>
        {item.descriptionAr && <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-2 md:text-[11px]">{item.descriptionAr}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <div className="leading-tight">
            {sizes.length > 1 && <span className="block text-[9px] font-bold text-ink-2">يبدأ من</span>}
            <span className="text-[15px] font-black text-brand-600 md:text-base">{money(minPrice, lang)}</span>
          </div>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={add}
            disabled={!item.isAvailable}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_8px_16px_-6px_rgba(234,88,12,.8)] transition disabled:opacity-40"
            aria-label={`add ${item.nameEn || item.nameAr}`}
          >
            <Plus className="size-4" strokeWidth={2.4} />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}

export default function MenuExplorer({ categories = [], items = [], menuItems = [] }: MenuExplorerProps) {
  const allItems: MenuItemDTO[] = (items.length > 0 ? items : menuItems).filter(Boolean);
  const params = useSearchParams();
  const openItemDialog = useApp((s) => s.openItemDialog);
  const [activeCat, setActiveCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [compact, setCompact] = useState(false);
  const listTop = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const setCartOpen = useApp((s) => s.setCartOpen);
  const cartLines = useApp((s) => s.cart);
  const logo = "/img/logo-sm.webp";

  // Same threshold as the site header: past it, the header slides away and this bar moves to the very top.
  useEffect(() => {
    const on = () => setCompact(window.scrollY > 140);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // /menu?c=<id> opens that section directly; otherwise start at the top of the page.
  useEffect(() => {
    const c = params?.get("c");
    const i = params?.get("i");
    const target = i ? allItems.find((x) => String(x.id) === i) : null;
    if (target) {
      // /menu?i=<item id>: jump to the item's section, scroll to its card and open it
      setActiveCat(String(target.categoryId));
      setTimeout(() => {
        document.getElementById(`item-${target.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        openItemDialog(target);
      }, 450);
    } else if (c && categories.some((x: any) => String(x.id) === c)) {
      setActiveCat(c);
      requestAnimationFrame(() => listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // keep the chosen section visible inside the swipe bar
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[data-on="1"]');
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activeCat]);

  const nudge = (dir: 1 | -1) => strip.current?.scrollBy({ left: dir * 220, behavior: "smooth" });

  const pill = (on: boolean) =>
    `shrink-0 snap-center whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition ${
      on
        ? "bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_8px_18px_-8px_rgba(234,88,12,0.85)] ring-2 ring-brand-300"
        : "border border-line bg-surface text-ink hover:bg-brand-500/10"
    }`;

  return (
    <div className="space-y-6" dir="rtl">
      {/* hero banner with search */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 p-5 text-white shadow-[0_24px_50px_-24px_rgba(234,88,12,.9)] md:p-8">
        <span className="pointer-events-none absolute -end-10 -top-16 size-56 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -bottom-20 start-1/3 size-48 rounded-full bg-black/10" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/lion-white.webp" alt="" className="pointer-events-none absolute -bottom-3 end-2 w-24 opacity-25 md:end-8 md:w-40" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur">
            <UtensilsCrossed className="size-3.5" strokeWidth={2} />
            منيو بروست الأسد
          </span>
          <h1 className="mt-2 text-2xl font-black leading-tight md:text-4xl">اختار وجبتك يا أسد</h1>
          <p className="mt-1 text-xs text-white/80 md:text-sm">{allItems.length} صنف في {cats.length} أقسام · كل حاجة سخنة ومقرمشة</p>
          <div className="relative mt-4 max-w-xl">
            <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-brand-600" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث عن وجبة أو صنف..."
              className="w-full rounded-full bg-white px-11 py-3 text-sm font-bold text-ink shadow-lg outline-none placeholder:text-ink-2"
            />
            {q && (
              <button onClick={() => setQ("")} className="absolute end-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-ink/5 text-ink" aria-label="مسح">
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* sticky bar: home (logo) button + all sections in one swipeable strip */}
      <div className={`sticky z-30 transition-[top] duration-300 ${compact ? "top-2 md:top-3" : "top-[4.6rem] md:top-24"}`}>
        <div className="flex items-center gap-2">
          <AnimatePresence initial={false}>
            {compact && (
              <motion.div
                key="home"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className="shrink-0"
              >
                <Link href="/" aria-label="الرئيسية" className="relative block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo} alt="" className="size-12 rounded-full bg-white object-cover shadow-[0_10px_24px_-10px_rgba(120,45,0,.6)] ring-2 ring-brand-500/40" />
                  <span className="absolute -bottom-0.5 -end-0.5 grid size-5 place-items-center rounded-full bg-brand-500 text-white ring-2 ring-white">
                    <House className="size-3" strokeWidth={2.6} />
                  </span>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex min-w-0 flex-1 items-center rounded-full border border-line bg-surface/95 shadow-[0_10px_30px_-16px_rgba(120,45,0,.45)] backdrop-blur">
            <button onClick={() => nudge(1)} className="ms-1 hidden size-8 shrink-0 place-items-center rounded-full text-brand-600 hover:bg-brand-500/10 md:grid" aria-label="يمين">
              <ChevronRight className="size-4" strokeWidth={2.4} />
            </button>
            <div ref={strip} className="flex min-w-0 flex-1 snap-x items-center gap-1.5 overflow-x-auto p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button data-on={activeCat === "all" ? "1" : undefined} onClick={() => pick("all")} className={pill(activeCat === "all")}>
                <LayoutGrid className="-mt-0.5 me-1 inline size-3.5" strokeWidth={2} />
                الكل
              </button>
              {cats.map((c: any) => (
                <button key={c.id} data-on={activeCat === c.id ? "1" : undefined} onClick={() => pick(c.id)} className={pill(activeCat === c.id)}>
                  {c.nameAr}
                </button>
              ))}
            </div>
            <button onClick={() => nudge(-1)} className="me-1 hidden size-8 shrink-0 place-items-center rounded-full text-brand-600 hover:bg-brand-500/10 md:grid" aria-label="شمال">
              <ChevronLeft className="size-4" strokeWidth={2.4} />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {compact && (
              <motion.button
                key="cart"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                onClick={() => setCartOpen(true)}
                className="icon-btn icon-btn-primary relative shrink-0"
                aria-label="السلة"
              >
                <BagIcon className="size-[21px]" />
                {cartCount(cartLines) > 0 && (
                  <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold leading-5 text-bg ring-2 ring-bg">
                    {cartCount(cartLines)}
                  </span>
                )}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* sections */}
      <div ref={listTop} className="scroll-mt-28 space-y-9">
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
              >
                <div
                  className={`mb-3 flex items-center gap-2.5 ${!single && more > 0 ? "cursor-pointer select-none" : ""}`}
                  onClick={!single && more > 0 ? () => setExpanded((e) => ({ ...e, [c.id]: !e[c.id] })) : undefined}
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-brand-500/12 text-brand-600">
                    <Icon className="size-[18px]" strokeWidth={1.9} />
                  </span>
                  <h2 className="text-lg font-black md:text-xl">{c.nameAr}</h2>
                  <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[10px] font-bold text-ink-2">{c.shown.length}</span>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent via-line to-line" />
                  {!single && more > 0 && (
                    <button className="flex shrink-0 items-center gap-1 rounded-full bg-brand-500 px-3 py-1 text-xs font-extrabold text-white shadow-[0_8px_16px_-8px_rgba(234,88,12,.9)]">
                      {open ? "أقل" : `+${more} صنف`}
                      <ChevronDown className={`size-3.5 transition ${open ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                  <AnimatePresence initial={false}>
                    {list.map((it: MenuItemDTO) => (
                      <MenuCard key={it.id} item={it} />
                    ))}
                  </AnimatePresence>
                </div>

                {!single && more > 0 && (
                  <button
                    onClick={() => setExpanded((e) => ({ ...e, [c.id]: !e[c.id] }))}
                    className={`mx-auto mt-4 flex items-center gap-2 rounded-full px-8 py-3 text-sm font-black transition active:scale-95 ${
                      open
                        ? "border-2 border-brand-500 bg-surface text-brand-700"
                        : "bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_14px_28px_-12px_rgba(234,88,12,.95)] ring-4 ring-brand-500/15"
                    }`}
                  >
                    {open ? "عرض أقل" : `عرض المزيد (${more})`}
                    <ChevronDown className={`size-4 ${open ? "rotate-180" : "animate-bounce"}`} strokeWidth={2.6} />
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
