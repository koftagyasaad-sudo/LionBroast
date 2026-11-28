"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, UtensilsCrossed } from "lucide-react";
import type { CategoryDTO, MenuItemDTO } from "@/lib/types";
import { useDict, useIsAr } from "@/lib/hooks";
import SectionHead from "@/components/SectionHead";

/** Asymmetric editorial mosaic of menu categories. */
export default function MenuPreview({ categories, items = [] }: { categories: CategoryDTO[]; items?: MenuItemDTO[] }) {
  const t = useDict();
  const isAr = useIsAr();

  const counts = new Map<string, number>();
  for (const it of items) counts.set(it.categoryId, (counts.get(it.categoryId) ?? 0) + 1);

  return (
    <section className="mx-auto max-w-6xl px-3 py-14 md:px-6">
      <SectionHead
        icon={<UtensilsCrossed className="size-3.5" strokeWidth={2} />}
        kicker={t.sections.menuKicker}
        title={t.sections.menuTitle}
        sub={t.sections.menuSub}
      />

      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        {categories.map((c, i) => {
          const big = i === 0;
          return (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 34 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className={big ? "col-span-2 row-span-2" : ""}
            >
              <Link
                href={`/menu?c=${c.id}`}
                className="card-lift group relative flex h-full min-h-[170px] flex-col justify-end overflow-hidden rounded-[1.75rem] border border-white/60 bg-brand-100 p-5 text-white shadow-[0_16px_40px_-20px_rgba(160,80,10,0.45)] md:min-h-[190px] dark:border-white/10 dark:bg-surface-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image && <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
                <div className="absolute inset-0 bg-gradient-to-t from-[#2a1203]/85 via-[#2a1203]/20 to-transparent" />
                <div className="relative">
                  <span className="glass-dark rounded-full px-3 py-1 text-[10px] font-bold">
                    {counts.get(c.id) ?? 0} {isAr ? "صنف" : "items"}
                  </span>
                  <h3 className={`mt-2 font-extrabold leading-tight ${big ? "text-2xl md:text-3xl" : "text-base md:text-lg"}`}>
                    {isAr ? c.nameAr : c.nameEn}
                  </h3>
                  <span className="mt-1 hidden text-[11px] font-semibold text-white/70 sm:block">{isAr ? c.nameEn : c.nameAr}</span>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-8 text-center">
        <Link href="/menu" className="btn btn-primary btn-lg group">
          {t.misc.viewAll}
          {isAr ? <ArrowLeft className="size-4 transition group-hover:-translate-x-1" strokeWidth={2} /> : <ArrowRight className="size-4 transition group-hover:translate-x-1" strokeWidth={2} />}
        </Link>
      </div>
    </section>
  );
}
