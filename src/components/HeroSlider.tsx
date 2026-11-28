"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, Bike, ChefHat, ChevronLeft, ChevronRight, Clock, Flame, Leaf, ShieldCheck, Star, UtensilsCrossed } from "lucide-react";
import type { ReactNode } from "react";
import { stripEmoji } from "@/lib/text";

/** Ingredient that floats gently and drifts at its own speed while scrolling. */
function Floater({ children, className, depth, delay }: { children: ReactNode; className: string; depth: number; delay: number }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, reduce ? 0 : -depth * 0.8]);
  return (
    <motion.div style={{ y }} className={`pointer-events-none absolute z-[5] aspect-square ${className}`}>
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.3, y: 40 }}
        animate={reduce ? undefined : { opacity: 1, scale: 1, y: [0, -14, 0], rotate: [0, 8, -6, 0] }}
        transition={{
          opacity: { duration: 0.8, delay },
          scale: { duration: 0.8, delay, type: "spring" },
          y: { duration: 5 + delay, repeat: Infinity, ease: "easeInOut", delay },
          rotate: { duration: 7 + delay, repeat: Infinity, ease: "easeInOut", delay },
        }}
        className="size-full"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export default function HeroSlider({ frontend, slides }: { frontend?: any; slides?: any[] }) {
  const defaultSlides = [
    {
      id: "slide-1",
      badge: "ساندوتش جديد",
      title: "سيمبا",
      subtitle: "قطعة صدر الدجاج المتبل بالخلطة السرية مع صوص شيدر وصوص الأسد ومايونيز.",
      image: frontend?.heroImage1 || "/img/sandwiches/cut-simba.webp",
      cutout: !frontend?.heroImage1,
      cta1Text: "اطلب الآن",
      cta1Link: "/menu",
      cta2Text: "شوف المنيو",
      cta2Link: "/menu",
    },
    {
      id: "slide-2",
      badge: "ساندوتش جديد",
      title: "تشيكن كينج",
      subtitle: "طبقتين دجاج مقرمش مع سموك بيف وتركي ومايونيز وصوص شيدر وصوص الأسد.",
      image: frontend?.heroImage2 || "/img/sandwiches/cut-chicken-king.webp",
      cutout: !frontend?.heroImage2,
      cta1Text: "اطلب الآن",
      cta1Link: "/menu",
      cta2Text: "شوف المنيو",
      cta2Link: "/menu",
    },
    {
      id: "slide-3",
      badge: "ساندوتش جديد",
      title: "هوت سكار",
      subtitle: "دجاج مقرمش بالخلطة السرية مع تايجر صوص وصوص شيدر وتركي وصوص الأسد.",
      image: frontend?.heroImage3 || "/img/sandwiches/cut-hot-scar.webp",
      cutout: !frontend?.heroImage3,
      cta1Text: "اطلب الآن",
      cta1Link: "/menu",
      cta2Text: "المنيو كامل",
      cta2Link: "/menu",
    },
  ];

  const currentSlides =
    frontend?.heroSlides && Array.isArray(frontend.heroSlides) && frontend.heroSlides.length > 0
      ? frontend.heroSlides
      : slides && slides.length > 0
        ? slides
        : defaultSlides;

  const [current, setCurrent] = useState(0);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  // Scroll-linked depth: the food drifts and scales while the text lifts away.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.1]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -50]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);

  useEffect(() => {
    const timer = setInterval(() => setCurrent((p) => (p + 1) % currentSlides.length), 6500);
    return () => clearInterval(timer);
  }, [currentSlides.length]);

  const slide = currentSlides[current] || currentSlides[0];
  const next = () => setCurrent((p) => (p + 1) % currentSlides.length);
  const prev = () => setCurrent((p) => (p - 1 + currentSlides.length) % currentSlides.length);

  const lionPieces = [
    { src: "/img/lion-white.webp", cls: "end-[2.5%] top-[4%] w-11 md:w-14", depth: -60, delay: 0.1 },
    { src: "/img/lion-white.webp", cls: "end-[2.5%] bottom-[4%] w-10 md:w-12", depth: -40, delay: 0.8 },
    { src: "/img/lion-orange.webp", cls: "start-[46%] top-[7%] hidden w-9 md:block", depth: -80, delay: 0.4 },
  ];

  return (
    <section ref={ref} className="relative px-3 pb-6 pt-24 md:px-6 md:pt-28" dir="rtl">
      <div className="mx-auto max-w-6xl">
        {/* wide window: the picture spans the full width, the text sits on top of it */}
        <div className="glass-strong relative h-[37rem] overflow-hidden rounded-[2.75rem] p-1.5 md:h-[33rem] md:rounded-[4rem]">
          <div className="relative size-full overflow-hidden rounded-[2.35rem] bg-gradient-to-br from-brand-400 via-brand-500 to-brand-600 md:rounded-[3.6rem]">
            {/* picture layer */}
            <motion.div style={reduce ? undefined : { y: imgY, scale: imgScale }} className="absolute inset-0">
              <AnimatePresence mode="wait">
                {slide.cutout ? (
                  <motion.div key={`c${current}`} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center text-[7rem] font-black leading-none tracking-tighter text-white/10 md:text-[13rem]">
                      BROAST
                    </span>
                    <motion.img
                      src={slide.image}
                      alt={stripEmoji(slide.title)}
                      initial={{ opacity: 0, scale: 0.8, y: 50, rotate: -6 }}
                      animate={reduce ? { opacity: 1, scale: 1, y: 0, rotate: 0 } : { opacity: 1, scale: 1, y: [0, -12, 0], rotate: 0 }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], y: { duration: 5, repeat: Infinity, ease: "easeInOut" } }}
                      className="absolute end-[1%] top-[3%] h-[44%] w-auto max-w-[92%] select-none object-contain drop-shadow-[0_35px_30px_rgba(90,30,0,0.5)] md:top-1/2 md:h-auto md:w-[56%] md:-translate-y-1/2"
                      draggable={false}
                    />
                  </motion.div>
                ) : (
                  <motion.div key={`p${current}`} className="absolute inset-0" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
                    {slide.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slide.image} alt={stripEmoji(slide.title)} className="size-full object-cover" />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* scrim keeps the text readable over the picture */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/95 via-bg/70 to-transparent to-60% md:bg-gradient-to-l md:from-bg/95 md:via-bg/75 md:to-transparent md:to-62%" />

            {/* floating lion logo + fried chicken */}
            {lionPieces.map((l, i) => (
              <Floater key={i} className={l.cls} depth={l.depth} delay={l.delay}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.src} alt="" className="size-full object-contain drop-shadow-[0_8px_10px_rgba(90,30,0,0.35)]" draggable={false} />
              </Floater>
            ))}
            <Floater className="end-[19%] top-[30%] hidden w-[15%] max-w-44 md:block" depth={-130} delay={0.5}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/chicken-pieces.webp" alt="" className="size-full -rotate-12 object-contain drop-shadow-[0_18px_16px_rgba(60,20,0,0.5)]" draggable={false} />
            </Floater>
            <Floater className="end-[1%] bottom-[16%] w-20 md:w-[13%] md:max-w-36" depth={-170} delay={0.2}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/chicken-pieces.webp" alt="" className="size-full rotate-12 -scale-x-100 object-contain drop-shadow-[0_14px_12px_rgba(60,20,0,0.5)]" draggable={false} />
            </Floater>
            <Floater className="start-[37%] bottom-[7%] hidden w-[8%] max-w-24 md:block" depth={-60} delay={1}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/chicken-pieces.webp" alt="" className="size-full rotate-[25deg] object-contain drop-shadow-[0_10px_10px_rgba(60,20,0,0.45)]" draggable={false} />
            </Floater>

            {/* text */}
            <motion.div
              style={reduce ? undefined : { y: textY, opacity: textOpacity }}
              className="relative z-10 flex h-full items-end p-6 pb-16 md:items-center md:p-14"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={current}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-md space-y-4 md:max-w-lg md:space-y-5"
                >
                  {slide.badge && (
                    <span className="eyebrow">
                      <Flame className="size-3.5" strokeWidth={2} />
                      {stripEmoji(slide.badge)}
                    </span>
                  )}
                  <h1 className="heading text-4xl sm:text-5xl md:text-6xl lg:text-7xl">
                    <span className="text-gradient">{stripEmoji(slide.title)}</span>
                  </h1>
                  <p className="text-sm leading-relaxed text-ink-2 md:text-base">{stripEmoji(slide.subtitle)}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link href={slide.cta1Link || "/menu"} className="btn btn-primary btn-lg">
                      <span>{stripEmoji(slide.cta1Text) || "اطلب الآن"}</span>
                      <ArrowLeft className="size-4" strokeWidth={2} />
                    </Link>
                    <Link href={slide.cta2Link || "/menu"} className="btn btn-glass btn-lg">
                      <UtensilsCrossed className="size-4" strokeWidth={1.75} />
                      <span>{stripEmoji(slide.cta2Text) || "شوف المنيو"}</span>
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* controls */}
            <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
              <button onClick={prev} className="icon-btn size-9" aria-label="السابق">
                <ChevronRight className="size-4" strokeWidth={2} />
              </button>
              <div className="glass flex items-center gap-1.5 rounded-full px-3 py-2.5">
                {currentSlides.map((s: any, i: number) => (
                  <button
                    key={s.id ?? i}
                    onClick={() => setCurrent(i)}
                    aria-label={`شريحة ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${i === current ? "w-6 bg-brand-500" : "w-1.5 bg-ink/25"}`}
                  />
                ))}
              </div>
              <button onClick={next} className="icon-btn size-9" aria-label="التالي">
                <ChevronLeft className="size-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2.5 text-xs font-semibold">
          {[
            { Icon: Clock, text: "يوصلك في ٣٠-٤٥ دقيقة" },
            { Icon: Star, text: "٤.٩ من +٢٬٤٠٠ تقييم" },
            { Icon: ShieldCheck, text: "دجاج طازج يومياً" },
          ].map(({ Icon, text }) => (
            <span key={text} className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-ink-2">
              <Icon className="size-3.5 text-brand-600" strokeWidth={1.9} />
              {text}
            </span>
          ))}
        </div>
      </div>

      {/* feature row, like the reference */}
      <div className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { Icon: Leaf, t: "مكونات طازجة", d: "تتجهز يومياً" },
          { Icon: ChefHat, t: "تتبيلة سرية", d: "وصفة الأسد الأصلية" },
          { Icon: Flame, t: "قرمشة عالية", d: "بروست ساخن" },
          { Icon: Bike, t: "توصيل سريع", d: "لحد باب بيتك" },
        ].map(({ Icon, t, d }) => (
          <div key={t} className="glass flex items-center gap-3 rounded-3xl p-3.5">
            <span className="icon-tile shrink-0">
              <Icon className="size-[18px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold md:text-sm">{t}</div>
              <div className="truncate text-[10px] text-ink-2 md:text-xs">{d}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
