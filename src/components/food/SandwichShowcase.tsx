"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SIGNATURES } from "@/lib/sandwiches";
import type { MenuItemDTO } from "@/lib/types";

const N = SIGNATURES.length;

function Card({ i, active, wide }: { i: number; active: MotionValue<number>; wide: boolean }) {
  const s = SIGNATURES[i];
  const [vw, setVw] = useState(1280);
  useEffect(() => {
    const on = () => setVw(window.innerWidth);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  // side sandwiches sit beside the centre one, smaller and peeking in from the edges
  const gap = wide ? 330 : vw * 0.42;
  const x = useTransform(active, (a) => (i - a) * gap);
  const rotateY = useTransform(active, (a) => Math.max(-40, Math.min(40, (a - i) * 26)));
  const rotateZ = useTransform(active, (a) => (i - a) * -3);
  const y = useTransform(active, (a) => Math.min(1, Math.abs(i - a)) * (wide ? 30 : 18));
  const scale = useTransform(active, (a) => 1 - Math.min(1, Math.abs(i - a)) * (wide ? 0.42 : 0.5));
  const z = useTransform(active, (a) => -Math.min(2, Math.abs(i - a)) * 160);
  const opacity = useTransform(active, (a) => {
    const d = Math.abs(i - a);
    return d <= 1 ? 1 - d * 0.35 : Math.max(0, 0.65 - (d - 1) * 1.2);
  });
  const zIndex = useTransform(active, (a) => 50 - Math.round(Math.abs(i - a) * 10));

  return (
    <motion.div
      style={{ x, y, rotateY, rotateZ, scale, z, opacity, zIndex, transformStyle: "preserve-3d" }}
      className="absolute left-1/2 top-1/2 -ml-[36vw] -mt-[36vw] flex aspect-square w-[72vw] max-w-[28rem] items-center justify-center sm:-ml-[13rem] sm:-mt-[13rem] sm:w-[26rem] sm:max-w-none"
    >
      {/* image box is centred in the card, so every sandwich sits in the middle of the circle */}
      <div className="relative w-full">
        <div className="absolute inset-x-[8%] bottom-[-6%] h-[18%] rounded-[50%] bg-[#7a2a00]/35 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={s.cutout}
          alt={`${s.nameAr} — ${s.nameEn}`}
          draggable={false}
          loading={i < 2 ? "eager" : "lazy"}
          className="relative w-full select-none drop-shadow-[0_30px_30px_rgba(120,40,0,0.35)]"
        />
      </div>
    </motion.div>
  );
}

/** 3D coverflow of the signature sandwiches. Independent of page scroll: arrows, swipe, dots and autoplay. */
export default function SandwichShowcase({ items = [] }: { hotline?: string; items?: MenuItemDTO[] }) {
  const [idx, setIdx] = useState(0);
  const [wide, setWide] = useState(true);
  const [paused, setPaused] = useState(false);
  const target = useMotionValue(0);
  const active = useSpring(target, { stiffness: 120, damping: 20, mass: 0.6 });
  const startX = useRef<number | null>(null);

  const cur0 = SIGNATURES[idx];
  const norm = (x: string) => x.replace(/\s+/g, "").replace(/\(.*?\)/g, "");
  const curItem = items.find((it) => norm(it.nameAr).startsWith(norm(cur0.nameAr)));
  const curSizes = curItem?.sizes ?? [];

  const go = useCallback(
    (n: number) => {
      const next = ((n % N) + N) % N;
      setIdx(next);
      target.set(next);
    },
    [target],
  );

  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 640);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => go(idx + 1), 5500);
    return () => clearInterval(t);
  }, [idx, paused, go]);

  const cur = SIGNATURES[idx];

  return (
    <div
      className="relative py-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(idx + 1);
        if (e.key === "ArrowRight") go(idx - 1);
      }}
    >
      <div className="relative">
        {/* white disc whose edge glows orange and then fades away into the page */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 size-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full sm:size-[32rem]"
          style={{
            background:
              "radial-gradient(closest-side, var(--surface) 0%, var(--surface) 74%, rgba(255,106,0,0.95) 86%, rgba(255,106,0,0.35) 94%, rgba(255,106,0,0) 100%)",
          }}
        />

        {/* 3D stage: vertical swipes still scroll the page */}
        <div
          className="relative h-[21rem] select-none sm:h-[28rem]"
          style={{ perspective: "1400px", touchAction: "pan-y" }}
          dir="ltr"
          onPointerDown={(e) => {
            startX.current = e.clientX;
            setPaused(true);
          }}
          onPointerUp={(e) => {
            if (startX.current != null) {
              const dx = e.clientX - startX.current;
              if (Math.abs(dx) > 45) go(dx < 0 ? idx + 1 : idx - 1);
            }
            startX.current = null;
          }}
          onPointerCancel={() => (startX.current = null)}
        >
          {SIGNATURES.map((_, i) => (
            <Card key={i} i={i} active={active} wide={wide} />
          ))}

          <button
            onClick={() => go(idx - 1)}
            className="icon-btn absolute left-1 top-1/2 z-[60] size-10 -translate-y-1/2 sm:left-6"
            aria-label="السابق"
          >
            <ChevronLeft className="size-5" strokeWidth={2} />
          </button>
          <button
            onClick={() => go(idx + 1)}
            className="icon-btn absolute right-1 top-1/2 z-[60] size-10 -translate-y-1/2 sm:right-6"
            aria-label="التالي"
          >
            <ChevronRight className="size-5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* caption */}
      <div className="relative z-10 mx-auto mt-4 w-full max-w-2xl px-4 text-center" dir="rtl">
        <motion.div
          key={cur.slug}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-center justify-center gap-2">
            {cur.isNew && <span className="eyebrow !py-0.5 !text-[10px]">جديد</span>}
            <span className="text-xs font-bold text-ink-2">Original / Spicy</span>
          </div>
          <h3 className="heading mt-2 text-3xl md:text-5xl">
            {curItem ? (
              <Link href={`/menu?i=${curItem.id}`}>
                <span className="text-gradient">{cur.nameAr}</span>
              </Link>
            ) : (
              <span className="text-gradient">{cur.nameAr}</span>
            )}
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-ink-2 md:text-sm">{cur.descAr}</p>
          {curItem && (
            <Link href={`/menu?i=${curItem.id}`} className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {curSizes.length > 1 ? (
                curSizes.map((sz) => (
                  <span key={sz.name} className="glass rounded-full px-3.5 py-1.5 text-sm font-extrabold">
                    {sz.name} <span className="text-brand-600">{sz.price} ج</span>
                  </span>
                ))
              ) : (
                <span className="glass rounded-full px-4 py-1.5 text-base font-extrabold text-brand-600">{curItem.price} ج</span>
              )}
            </Link>
          )}
        </motion.div>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {SIGNATURES.map((s, i) => (
            <button
              key={s.slug}
              onClick={() => go(i)}
              aria-label={s.nameAr}
              className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-brand-500" : "w-1.5 bg-ink/25"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
