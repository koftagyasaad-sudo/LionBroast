"use client";

import { Flame, Plus } from "lucide-react";
import type { MenuItemDTO } from "@/lib/types";
import { useApp } from "@/store/app-store";
import { useDict, useIsAr } from "@/lib/hooks";
import { money } from "@/lib/utils";
import ItemImage from "@/components/ItemImage";
import { cn } from "@/lib/utils";

export default function MenuItemCard({
  item,
  rail = false,
  onSelect,
}: {
  item: MenuItemDTO;
  rail?: boolean;
  onSelect?: () => void;
}) {
  const t = useDict();
  const isAr = useIsAr();
  const lang = useApp((s) => s.lang);
  const addItem = useApp((s) => s.addItem);
  const openItemDialog = useApp((s) => s.openItemDialog);
  const pushToast = useApp((s) => s.pushToast);

  const sizes = item.sizes ?? [];
  const needsOptions = item.spicyOption || sizes.length > 0;
  const minPrice = sizes.length ? Math.min(item.price, ...sizes.map((s) => s.price)) : item.price;

  const onAdd = () => {
    if (needsOptions) {
      openItemDialog(item);
      return;
    }
    addItem(
      {
        key: item.id,
        id: item.id,
        nameAr: item.nameAr,
        nameEn: item.nameEn || item.nameAr,
        image: item.image,
        unitPrice: item.price,
        flavor: null,
        sizeLabel: null,
      },
      1,
    );
    pushToast({ title: `${t.cart.added} — ${isAr ? item.nameAr : item.nameEn}`, desc: t.cart.addedSub, tone: "ok" });
  };

  return (
    <div
      className={cn(
        "group card-lift glass relative flex flex-col overflow-hidden rounded-[1.75rem] p-2.5",
        rail ? "w-[270px] shrink-0 snap-start" : "h-full",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem]">
        <ItemImage
          id={item.id}
          src={item.image}
          alt={(isAr ? item.nameAr : item.nameEn) || item.nameAr}
          className="transition duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
        {item.isBestSeller && (
          <span className="flame-badge absolute start-3 top-3 flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow-lg">
            <Flame className="size-3.5" strokeWidth={2} />
            {t.misc.bestSeller}
          </span>
        )}
        {item.spicyOption && (
          <span
            className="absolute end-3 top-3 grid size-8 place-items-center rounded-full glass-dark text-cheese-300"
            title={t.cart.spicy}
          >
            <Flame className="size-4" strokeWidth={2} />
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-3 pb-2 pt-4">
        <div className="flex items-start justify-between gap-2">
          <h3
            onClick={onSelect}
            className={cn("text-base font-extrabold leading-snug", onSelect && "cursor-pointer hover:text-brand-600")}
          >
            {isAr ? item.nameAr : item.nameEn || item.nameAr}
          </h3>
        </div>
        <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-ink-2">
          {isAr ? item.descriptionAr : item.descriptionEn}
        </p>
        {sizes.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((sz) => (
              <span key={sz.name} className="rounded-full border border-line bg-surface/70 px-2.5 py-1 text-[11px] font-bold text-ink-2">
                {sz.name} <span className="text-brand-600">{money(sz.price, lang)}</span>
              </span>
            ))}
          </div>
        )}
        <div className="mt-1 flex items-center justify-between">
          <div>
            {sizes.length > 1 && <span className="block text-[10px] font-semibold text-ink-2">{t.misc.from}</span>}
            <span className="text-lg font-extrabold text-brand-600">{money(minPrice, lang)}</span>
          </div>
          <button
            onClick={onAdd}
            disabled={!item.isAvailable}
            className="icon-btn icon-btn-primary disabled:opacity-40"
            aria-label={`add ${item.nameEn}`}
          >
            <Plus className="size-[18px]" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}
