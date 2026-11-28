"use client";

import { Sandwich } from "lucide-react";
import SectionHead from "@/components/SectionHead";
import SandwichShowcase from "@/components/food/SandwichShowcase";
import type { MenuItemDTO } from "@/lib/types";

/** Scroll-driven "pull the sandwich apart" showcase followed by the sandwich items. */
export default function SandwichSection({ items, hotline }: { items: MenuItemDTO[]; hotline?: string }) {
  return (
    <section id="sandwiches" dir="rtl">
      <div className="mx-auto max-w-6xl px-3 pt-14 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead
            icon={<Sandwich className="size-3.5" strokeWidth={2} />}
            kicker="السندوتشات"
            title="سندوتشات الأسد الجديدة"
            sub="اسحب أو اضغط على الأسهم وشوف كل سندوتش بحجمه الحقيقي، دجاج مقرمش بالخلطة السرية وصوصات الأسد."
          />
        </div>
      </div>

      <SandwichShowcase hotline={hotline} items={items} />

    </section>
  );
}
