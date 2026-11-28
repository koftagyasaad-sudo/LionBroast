"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, PhoneCall } from "lucide-react";
import { SIGNATURES } from "@/lib/sandwiches";

const N = SIGNATURES.length;

function Card({ i, active, wide }: { i: number; active: MotionValue<number>; wide: boolean }) {
  const s = SIGNATURES[i];
  const gap = wide ? 420 : 170;
  const x = useTransform(active, (a) => (i - a) * gap);
  const rotateY = useTransform(active, (a) => Math.max(-50, Math.min(50, (a - i) * 34)));
  const rotateZ = useTransform(active, (a) => (i - a) * -3);
  const y = useTransform(active, (a) => Math.abs(i - a) * 26);
  const scale = useTransform(active, (a) => 1 - Math.min(1, Math.abs(i - a)) * 0.22);
  const z = useTransform(active, (a) => -Math.min(2, Math.abs(i - a)) * 160);
  const opacity = useTransform(active, (a) => Math.max(0, 1 - Math.max(0, Math.abs(i - a) - 1.2) * 1.4));
  const zIndex = useTransform(active, (a) => 50 - Math.round(Math.abs(i - a) * 10));

  return (
    <motion.div
      style={{ x, y, rotateY, rotateZ, scale, z, opacity, zIndex, transformStyle: "preserve-3d" }}
      className="absolute left-1/2 top-1/2 -ml-[43vw] -mt-[28vw] w-[86vw] max-w-[28rem] sm:-ml-[13rem] sm:-mt-[11rem] sm:w-[26rem] sm:max-w-none"
    >
      <div className="absolute inset-x-[8%] bottom-[-6%] h-[18%] rounded-[50%] bg-[#7a2a00]/35 blur-2xl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={s.cutout}
        alt={`${s.nameAr} — ${s.nameEn}`}
        draggable={false}
        loading={i < 2 ? "eager" : "lazy"}
        className="relative w-full select-none drop-shadow-[0_30px_30px_rgba(120,40,0,0.35)]"
      />
    </motion.div>
  );
}

/** Scroll-scrubbed 3D coverflow of the signature sandwiches. */
export default function SandwichShowcase({ hotline = "0248813666" }: { hotline?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 24, mass: 0.4 });
  const active = useTransform(smooth, [0.04, 0.96], [0, N - 1]);
  const [idx, setIdx] = useState(0);
  const [wide, setWide] = useState(true);

  useMotionValueEvent(active, "change", (v) => setIdx(Math.max(0, Math.min(N - 1, Math.round(v)))));
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 640);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const cur = SIGNATURES[idx];

  return (
    <div ref={ref} style={{ height: `${N * 90 + 60}vh` }} className="relative">
      <div className="sticky top-0 flex h-screen flex-col overflow-hidden pt-20">
        <div className="pointer-events-none absolute left-1/2 top-[40%] size-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 opacity-90 shadow-[0_0_120px_30px_rgba(255,106,0,0.35)] sm:size-[28rem]" />

        {/* 3D stage */}
        <div className="perspective relative min-h-0 flex-1" style={{ perspective: "1400px" }} dir="ltr">
          {SIGNATURES.map((_, i) => (
            <Card key={i} i={i} active={active} wide={wide} />
          ))}
        </div>

        {/* caption */}
        <div className="relative z-10 mx-auto w-full max-w-2xl px-4 pb-6 text-center" dir="rtl">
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
              <span className="text-gradient">{cur.nameAr}</span>
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-ink-2 md:text-sm">{cur.descAr}</p>
          </motion.div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link href="/menu" className="btn btn-primary btn-md">
              اطلب الآن
              <ArrowLeft className="size-4" strokeWidth={2} />
            </Link>
            <a href={`tel:${hotline}`} className="btn btn-glass btn-md">
              <PhoneCall className="size-4" strokeWidth={1.9} />
              <span dir="ltr">{hotline}</span>
            </a>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden>
            {SIGNATURES.map((s, i) => (
              <span key={s.slug} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-brand-500" : "w-1.5 bg-ink/25"}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
