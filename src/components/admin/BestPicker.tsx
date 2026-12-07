"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Flame, Plus, Search, X } from "lucide-react";
import { MAX_BEST_PICKS, DEFAULT_BEST_COUNT } from "@/lib/best-picks";

interface Props {
  items: any[];
  categories: any[];
  value: string[];
  onChange: (ids: string[]) => void;
}

/** Chooses which menu items appear in "اختيارات الأسود المفضلة" on the homepage, and in what order. */
export default function BestPicker({ items, categories, value, onChange }: Props) {
  const [q, setQ] = useState("");

  const byId = useMemo(() => new Map(items.map((i) => [String(i.id), i])), [items]);
  const catName = useMemo(() => new Map(categories.map((c) => [String(c.id), String(c.nameAr ?? c.name ?? "")])), [categories]);
  const picked = value.map((id) => byId.get(id)).filter(Boolean) as any[];
  const full = value.length >= MAX_BEST_PICKS;

  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else if (!full) onChange([...value, id]);
  };
  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[idx], next[j]] = [next[j], next[idx]];
    onChange(next);
  };

  const needle = q.trim();
  const groups = useMemo(() => {
    const filtered = items.filter((i) => !needle || String(i.nameAr ?? "").includes(needle));
    const map = new Map<string, any[]>();
    for (const it of filtered) {
      const k = String(it.categoryId);
      map.set(k, [...(map.get(k) ?? []), it]);
    }
    return Array.from(map.entries());
  }, [items, needle]);

  return (
    <div className="glass space-y-5 rounded-[2rem] p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <h3 className="flex items-center gap-2 text-base font-extrabold">
          <Flame className="size-4 text-brand-500" />
          اختيارات الأسود المفضلة (الصفحة الرئيسية)
        </h3>
        <span className="text-[11px] font-bold text-ink-2">
          {value.length} من {MAX_BEST_PICKS}
        </span>
      </div>

      <p className="text-[11px] leading-relaxed text-ink-2">
        اختار الأصناف اللي تظهر في القسم ده، وبالترتيب اللي تحبه. لو مفيش أي صنف مختار، بيظهر أول {DEFAULT_BEST_COUNT} أصناف من المنيو
        زي ما كان. الصنف اللي تقفله من المنيو بيختفي من القسم لوحده. بعد الاختيار اضغط زر حفظ التعديلات فوق.
      </p>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-bg p-4 text-xs font-bold text-ink-2">
          مفيش أصناف متاحة هنا. لو حسابك مالوش صلاحية المنيو، اطلبها من المالك.
        </div>
      ) : (
        <>
          {/* المختار حالياً */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold">الظاهر حالياً (بالترتيب)</div>
            {picked.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line p-4 text-center text-[11px] font-bold text-ink-2">
                لسه مفيش اختيار. القسم بيعرض أول {DEFAULT_BEST_COUNT} أصناف من المنيو.
              </div>
            ) : (
              <ol className="space-y-2">
                {picked.map((it, idx) => (
                  <li key={it.id} className="flex items-center gap-2 rounded-2xl border border-brand-400/40 bg-brand-500/5 p-2">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-500 text-[11px] font-black text-white">{idx + 1}</span>
                    {it.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.image} alt="" loading="lazy" className="size-10 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="size-10 shrink-0 rounded-xl bg-ink/5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold">{it.nameAr}</div>
                      <div className="truncate text-[10px] text-ink-2">
                        {catName.get(String(it.categoryId)) || "—"}
                        {!it.isAvailable && <span className="ms-1 font-bold text-red-400">(مقفول من المنيو، مش هيظهر)</span>}
                      </div>
                    </div>
                    <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} aria-label="فوق" className="grid size-8 place-items-center rounded-xl bg-ink/5 hover:bg-ink/10 disabled:opacity-30">
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button type="button" onClick={() => move(idx, 1)} disabled={idx === picked.length - 1} aria-label="تحت" className="grid size-8 place-items-center rounded-xl bg-ink/5 hover:bg-ink/10 disabled:opacity-30">
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button type="button" onClick={() => toggle(String(it.id))} aria-label="شيل" className="grid size-8 place-items-center rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20">
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {value.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="text-[11px] font-bold text-red-400 hover:text-red-300">
                مسح كل الاختيارات (الرجوع لأول {DEFAULT_BEST_COUNT} أصناف)
              </button>
            )}
          </div>

          {/* كل أصناف المنيو */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold">كل أصناف المنيو</div>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث باسم الصنف"
                data-nosave
                className="w-full rounded-xl border border-line bg-bg py-2.5 pe-3.5 ps-9 text-xs font-semibold text-ink outline-none transition focus:border-brand-500"
              />
            </div>
            {full && <div className="text-[11px] font-bold text-amber-500">وصلت للحد الأقصى ({MAX_BEST_PICKS}). شيل صنف عشان تضيف غيره.</div>}

            <div className="max-h-[26rem] space-y-4 overflow-y-auto rounded-2xl border border-line bg-bg/60 p-3">
              {groups.length === 0 && <div className="p-3 text-center text-[11px] font-bold text-ink-2">مفيش نتيجة</div>}
              {groups.map(([cid, list]) => (
                <div key={cid} className="space-y-1.5">
                  <div className="text-[11px] font-black text-brand-600">{catName.get(cid) || "بدون قسم"}</div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {list.map((it) => {
                      const id = String(it.id);
                      const on = value.includes(id);
                      const blocked = !on && full;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggle(id)}
                          disabled={blocked}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-start text-xs font-bold transition disabled:opacity-40 ${
                            on ? "border-brand-500 bg-brand-500/10 text-brand-700 dark:text-brand-300" : "border-line bg-surface/60 hover:border-brand-400/60"
                          }`}
                        >
                          <span className={`grid size-5 shrink-0 place-items-center rounded-full ${on ? "bg-brand-500 text-white" : "bg-ink/10 text-ink-2"}`}>
                            {on ? <Check className="size-3" strokeWidth={3} /> : <Plus className="size-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0 flex-1 truncate">{it.nameAr}</span>
                          {!it.isAvailable && <span className="shrink-0 text-[10px] font-bold text-red-400">مقفول</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
