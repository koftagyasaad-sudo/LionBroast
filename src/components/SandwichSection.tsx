"use client";

import Link from "next/link";
import { ArrowLeft, Sandwich } from "lucide-react";
import SectionHead from "@/components/SectionHead";
import ExplodedSandwich from "@/components/food/ExplodedSandwich";
import MenuItemCard from "@/components/MenuItemCard";
import Reveal from "@/components/motion/Reveal";
import type { MenuItemDTO } from "@/lib/types";

/** Scroll-driven "pull the sandwich apart" showcase followed by the sandwich items. */
export default function SandwichSection({ items }: { items: MenuItemDTO[] }) {
  return (
    <section id="sandwiches" dir="rtl">
      <div className="mx-auto max-w-6xl px-3 pt-14 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead
            icon={<Sandwich className="size-3.5" strokeWidth={2} />}
            kicker="السندوتشات"
            title="طبقة فوق طبقة.. طعم ملهوش زي"
            sub="كمّل اسكرول وشوف السندوتش بيتفكك قدامك: كل طبقة بتتحضر طازجة وبإيد شيف."
          />
        </div>
      </div>

      <ExplodedSandwich />

      {items.length > 0 && (
        <div className="mx-auto max-w-6xl px-3 pb-6 md:px-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.slice(0, 4).map((it, i) => (
              <Reveal key={it.id} delay={i * 0.07} className="h-full">
                <MenuItemCard item={it} />
              </Reveal>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/menu" className="btn btn-primary btn-lg">
              كل السندوتشات في المنيو
              <ArrowLeft className="size-4" strokeWidth={2} />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
