"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Flame } from "lucide-react";
import { useApp } from "@/store/app-store";
import { toCartItem } from "@/lib/cart";
import { stripEmoji } from "@/lib/text";
import { parseSizes } from "@/lib/sizes";
import { pickBestItems } from "@/lib/best-picks";
import SectionHead from "@/components/SectionHead";
import LionHandFan from "@/components/LionHandFan";

interface BestSellersProps {
  categories?: any[];
  items?: any[];
  data?: any[];
  expanded?: boolean;
  /** the `bestItemIds` setting from the dashboard (empty = first four items, as before) */
  bestIds?: unknown;
}

export default function BestSellers({ categories = [], items = [], data = [], bestIds }: BestSellersProps) {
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

        <LionHandFan
          items={displayItems}
          spicy={spicy}
          setSpicy={setSpicy}
          onAdd={handleAdd}
        />
      </div>
    </section>
  );
}
