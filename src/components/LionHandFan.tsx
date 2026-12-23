"use client";

import { imgAt } from "@/lib/img-width";
import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Drumstick, Plus } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import { parseSizes } from "@/lib/sizes";

interface Props {
  items: any[];
  spicy: Record<string, boolean>;
  setSpicy: (fn: (m: Record<string, boolean>) => Record<string, boolean>) => void;
  onAdd: (item: any) => void;
}

export default function LionHandFan({ items, spicy, setSpicy, onAdd }: Props) {
  const [a, setA] = useState(0);
  const startX = useRef<number | null>(null);
  const n = items.length;

  const go = (i: number) => {
    const next = Math.max(0, Math.min(n - 1, i));
    if (next !== a) setA(next);
  };

  return (
    <div className="-mx-3 select-none md:mx-0" dir="ltr">
      <div
        className="relative mx-auto grid w-full max-w-4xl touch-pan-y justify-items-center overflow-hidden py-4 [container-type:inline-size]"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(a + 1);
          if (e.key === "ArrowRight") go(a - 1);
        }}
        onPointerDown={(e) => {
          startX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const d = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(d) > 45) go(d < 0 ? a + 1 : a - 1);
        }}
      >
        {items.map((item, i) => {
          const o = a - i;
          const ab = Math.abs(o);
          const active = o === 0;
          const name = stripEmoji(item.nameAr || item.name || "وجبة بروست");
          const desc = stripEmoji(item.descriptionAr || item.description || "");
          const sizes = parseSizes(item.sizes);
          const price = Number(sizes[0]?.price ?? item.price ?? 0);
          const img = item.imageUrl || item.image || "";
          return (
            <article
              key={item.id || i}
              dir="rtl"
              onClick={() => !active && go(i)}
              aria-hidden={ab > 2}
              className="col-start-1 row-start-1 w-[min(calc(100cqw-1rem),32rem)] origin-[50%_190%] overflow-hidden rounded-[1.75rem] border border-line bg-surface text-ink shadow-[0_18px_40px_-14px_rgba(120,50,0,0.45)] transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{
                transform: `rotate(${o * 9}deg) scale(${active ? 1 : 0.94})`,
                zIndex: 20 - ab,
                opacity: ab > 2 ? 0 : 1,
                filter: active ? "none" : "brightness(0.93) saturate(0.9)",
                pointerEvents: ab > 2 ? "none" : "auto",
                cursor: active ? "default" : "pointer",
              }}
            >
              <div className="relative aspect-[5/4] md:aspect-[16/10] bg-gradient-to-br from-brand-400 to-brand-600">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imgAt(img, 1080)} alt={name} loading="lazy" className="size-full object-cover" draggable={false} />
                ) : (
                  <div className="grid size-full place-items-center text-white/80">
                    <Drumstick className="size-14" strokeWidth={1.4} />
                  </div>
                )}
                <span className="absolute end-2.5 top-2.5 rounded-full bg-black/65 px-3 py-1 text-[11px] font-extrabold text-amber-300 backdrop-blur">
                  #{i + 1} الأكثر طلباً
                </span>
              </div>
              <div className="px-4 pb-3.5 pt-2.5 text-center">
                {active ? (
                  <Link href={`/menu?i=${item.id}`} className="block">
                    <h3 className="text-sm font-extrabold leading-snug">{name}</h3>
                  </Link>
                ) : (
                  <h3 className="text-sm font-extrabold leading-snug">{name}</h3>
                )}
                {desc && <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-2">{desc}</p>}
                {item.spicyOption && active && (
                  <div className="mt-2 inline-flex rounded-full bg-ink/5 p-1 text-[11px] font-extrabold">
                    {[
                      { v: false, label: "عادي" },
                      { v: true, label: "سبايسي" },
                    ].map((op) => (
                      <button
                        key={op.label}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSpicy((m) => ({ ...m, [item.id]: op.v }));
                        }}
                        className={`rounded-full px-3 py-1 transition ${Boolean(spicy[item.id]) === op.v ? (op.v ? "bg-red-500 text-white" : "bg-brand-500 text-white") : "text-ink-2"}`}
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-lg font-extrabold text-brand-600">{price}</span>
                    <span className="ms-1 text-[11px] font-semibold text-ink-2">ج.م</span>
                  </div>
                  {active && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdd(item);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-4 py-1.5 text-xs font-extrabold text-white shadow-md transition active:scale-95"
                    >
                      <Plus className="size-3.5" strokeWidth={2.5} />
                      أضف
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {n > 1 && (
        <div className="mt-2 flex items-center justify-center gap-4">
          <button onClick={() => go(a + 1)} disabled={a >= n - 1} aria-label="التالي" className="grid size-11 place-items-center rounded-full border border-line bg-surface/80 transition hover:border-brand-400 disabled:opacity-30">
            <ChevronLeft className="size-5" />
          </button>
          <div className="flex items-center gap-1.5">
            {items.map((_, i) => (
              <button
                key={i}
                onClick={() => go(i)}
                aria-label={`الصنف ${i + 1}`}
                className={`h-2 rounded-full transition-all ${i === a ? "w-6 bg-brand-500" : "w-2 bg-ink/20"}`}
              />
            ))}
          </div>
          <button onClick={() => go(a - 1)} disabled={a <= 0} aria-label="السابق" className="grid size-11 place-items-center rounded-full border border-line bg-surface/80 transition hover:border-brand-400 disabled:opacity-30">
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
