"use client";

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

/** The lion's paw (palm behind the cards, fingers + claws in front) so the cards look held in his hand. */
function PawBack() {
  return (
    <svg aria-hidden viewBox="0 0 360 170" className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] mx-auto h-auto w-[min(100%,26rem)]">
      <rect x="128" y="110" width="104" height="60" fill="#D9741A" />
      <ellipse cx="180" cy="96" rx="140" ry="56" fill="#F29A35" stroke="#8A4308" strokeWidth="3" />
      <ellipse cx="180" cy="112" rx="96" ry="34" fill="#E5851F" />
    </svg>
  );
}

function PawFront({ gripKey }: { gripKey: number }) {
  const fingers = [
    { cx: 66, cy: 70, rx: 30, ry: 40 },
    { cx: 140, cy: 52, rx: 32, ry: 44 },
    { cx: 220, cy: 52, rx: 32, ry: 44 },
    { cx: 294, cy: 70, rx: 30, ry: 40 },
  ];
  return (
    <svg
      key={gripKey}
      aria-hidden
      viewBox="0 0 360 170"
      className="lion-grip pointer-events-none absolute inset-x-0 bottom-0 z-[40] mx-auto h-auto w-[min(100%,26rem)]"
    >
      {fingers.map((f, i) => (
        <g key={i}>
          <ellipse cx={f.cx} cy={f.cy + 18} rx={f.rx} ry={f.ry} fill="#F29A35" stroke="#8A4308" strokeWidth="3" />
          <ellipse cx={f.cx - 8} cy={f.cy - 2} rx={f.rx * 0.38} ry={f.ry * 0.3} fill="#FFC27A" opacity="0.7" />
          <path
            d={`M${f.cx - 9} ${f.cy - f.ry + 20} L${f.cx} ${f.cy - f.ry + 2} L${f.cx + 9} ${f.cy - f.ry + 20} Z`}
            fill="#FFF3E0"
            stroke="#8A4308"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      ))}
      <path d="M0 170 L0 120 Q40 112 70 126 Q180 150 290 126 Q320 112 360 120 L360 170 Z" fill="#F29A35" stroke="#8A4308" strokeWidth="3" />
      <path d="M60 140 q6 -8 12 0 M150 146 q6 -8 12 0 M240 146 q6 -8 12 0 M300 140 q6 -8 12 0" stroke="#B9600F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function LionHandFan({ items, spicy, setSpicy, onAdd }: Props) {
  const [a, setA] = useState(0);
  const [grip, setGrip] = useState(0);
  const startX = useRef<number | null>(null);
  const n = items.length;

  const go = (i: number) => {
    const next = Math.max(0, Math.min(n - 1, i));
    if (next !== a) {
      setA(next);
      setGrip((g) => g + 1);
    }
  };

  return (
    <div className="select-none" dir="ltr">
      <div
        className="relative mx-auto h-[34rem] w-full max-w-3xl touch-pan-y overflow-hidden sm:h-[36rem]"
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
        <PawBack />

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
              className="absolute left-1/2 top-6 w-[15.5rem] -ml-[7.75rem] origin-[50%_150%] overflow-hidden rounded-[1.5rem] border-2 border-[#3A1304] bg-[#FFF6E8] text-[#2A1203] shadow-xl transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:w-64 sm:-ml-32"
              style={{
                transform: `rotate(${o * 13}deg) scale(${active ? 1 : 0.92})`,
                zIndex: 20 - ab,
                opacity: ab > 2 ? 0 : 1,
                filter: active ? "none" : "brightness(0.9)",
                pointerEvents: ab > 2 ? "none" : "auto",
                cursor: active ? "default" : "pointer",
              }}
            >
              <div className="relative h-40 border-b-2 border-[#3A1304] bg-[#FF8A2A]">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt={name} className="size-full object-cover" draggable={false} />
                ) : (
                  <div className="grid size-full place-items-center text-[#FFF6E8]">
                    <Drumstick className="size-14" strokeWidth={1.4} />
                  </div>
                )}
                <span className="absolute end-2.5 top-2.5 rounded-full bg-[#3A1304] px-3 py-1 text-[11px] font-extrabold text-[#FFD65C]">
                  #{i + 1} الأكثر طلباً
                </span>
              </div>
              <div className="px-4 pb-16 pt-3 text-center">
                {active ? (
                  <Link href={`/menu?i=${item.id}`} className="block">
                    <h3 className="text-base font-extrabold leading-snug">{name}</h3>
                  </Link>
                ) : (
                  <h3 className="text-base font-extrabold leading-snug">{name}</h3>
                )}
                {desc && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#7A2E08]">{desc}</p>}
                {item.spicyOption && active && (
                  <div className="mt-2 inline-flex rounded-full bg-[#3A1304]/10 p-1 text-[11px] font-extrabold">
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
                        className={`rounded-full px-3 py-1 transition ${Boolean(spicy[item.id]) === op.v ? (op.v ? "bg-red-500 text-white" : "bg-[#FF6A00] text-white") : "text-[#7A2E08]"}`}
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xl font-extrabold text-[#E25500]">{price}</span>
                    <span className="ms-1 text-[11px] font-semibold text-[#7A2E08]">ج.م</span>
                  </div>
                  {active && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdd(item);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FF6A00] px-4 py-2 text-xs font-extrabold text-white shadow-md transition active:scale-95"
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

        <PawFront gripKey={grip} />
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
