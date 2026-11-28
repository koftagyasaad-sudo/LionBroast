"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, Bike, ChefHat, ChevronLeft, ChevronRight, Clock, Flame, Leaf, ShieldCheck, Star, UtensilsCrossed } from "lucide-react";
import type { ReactNode } from "react";
import { ChiliPiece, LeafPiece, SesameSeed, TomatoSlice } from "@/components/food/Ingredients";
import { stripEmoji } from "@/lib/text";
import Tilt from "@/components/motion/Tilt";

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
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const imgRotate = useTransform(scrollYProgress, [0, 1], [0, -5]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -50]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);

  useEffect(() => {
    const timer = setInterval(() => setCurrent((p) => (p + 1) % currentSlides.length), 6500);
    return () => clearInterval(timer);
  }, [currentSlides.length]);

  const slide = currentSlides[current] || currentSlides[0];
  const next = () => setCurrent((p) => (p + 1) % currentSlides.length);
  const prev = () => setCurrent((p) => (p - 1 + currentSlides.length) % currentSlides.length);

  return (
    <section ref={ref} className="relative overflow-hidden px-3 pb-6 pt-24 md:px-6 md:pt-28" dir="rtl">
      <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
        {/* Text */}
        <motion.div style={reduce ? undefined : { y: textY, opacity: textOpacity }} className="order-2 lg:order-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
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
              <p className="max-w-lg text-sm leading-relaxed text-ink-2 md:text-base">{stripEmoji(slide.subtitle)}</p>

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

          <div className="mt-7 flex flex-wrap gap-2.5 text-xs font-semibold">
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
        </motion.div>

        {/* Visual */}
        <div className="order-1 lg:order-2">
          <Tilt className="relative" max={5}>
            <div className="relative mx-auto aspect-square w-full max-w-[30rem] sm:max-w-[34rem]">
              <div className="pointer-events-none absolute inset-0 -z-0 grid place-items-center">
                <span className="text-outline-faint select-none whitespace-nowrap text-[4.6rem] font-black leading-none tracking-tighter sm:text-[7rem]">BROAST</span>
              </div>
              <div className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-br from-brand-300/70 to-brand-500/20 blur-3xl" />

              {slide.cutout ? (
                <>
                  <div className="absolute inset-[10%] rounded-full bg-gradient-to-br from-brand-400 to-brand-600 shadow-[0_0_100px_20px_rgba(255,106,0,0.3)]" />
                  <motion.div
                    style={reduce ? undefined : { y: imgY, scale: imgScale, rotate: imgRotate }}
                    className="absolute inset-x-[-2%] inset-y-[8%] grid place-items-center"
                  >
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={current}
                        src={slide.image}
                        alt={stripEmoji(slide.title)}
                        initial={{ opacity: 0, scale: 0.7, y: 60, rotate: -8 }}
                        animate={reduce ? { opacity: 1, scale: 1, y: 0, rotate: 0 } : { opacity: 1, scale: 1, y: [0, -12, 0], rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.85, y: -30 }}
                        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], y: { duration: 5, repeat: Infinity, ease: "easeInOut" } }}
                        className="w-full select-none drop-shadow-[0_35px_30px_rgba(120,40,0,0.45)]"
                        draggable={false}
                      />
                    </AnimatePresence>
                  </motion.div>
                </>
              ) : (
              <motion.div
                style={reduce ? undefined : { y: imgY, scale: imgScale, rotate: imgRotate }}
                className="glass-strong absolute inset-[9%] overflow-hidden rounded-full p-2.5"
              >
                <div className="relative size-full overflow-hidden rounded-full bg-gradient-to-br from-brand-200 via-brand-100 to-white dark:from-brand-700/40 dark:via-surface-2 dark:to-surface">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current}
                      initial={{ opacity: 0, scale: 1.15, rotate: -6 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0"
                    >
                      {slide.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={slide.image} alt={stripEmoji(slide.title)} className="size-full object-cover" />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
              )}

              {/* floating ingredients, each at its own scroll depth */}
              <Floater className="start-[2%] top-[8%] w-[17%]" depth={-140} delay={0}>
                <TomatoSlice className="size-full drop-shadow-[0_10px_10px_rgba(150,30,0,0.35)]" />
              </Floater>
              <Floater className="end-[2%] top-[4%] w-[15%]" depth={-90} delay={0.6}>
                <LeafPiece className="size-full drop-shadow-[0_10px_10px_rgba(30,90,0,0.3)]" />
              </Floater>
              <Floater className="start-[4%] bottom-[10%] w-[14%]" depth={-60} delay={1.1}>
                <ChiliPiece className="size-full drop-shadow-[0_10px_10px_rgba(120,0,0,0.3)]" />
              </Floater>
              <Floater className="end-[6%] bottom-[14%] w-[16%]" depth={-170} delay={0.3}>
                <TomatoSlice className="size-full drop-shadow-[0_10px_10px_rgba(150,30,0,0.35)]" />
              </Floater>
              <Floater className="end-[24%] top-[0%] w-[8%]" depth={-40} delay={0.9}>
                <SesameSeed className="size-full" />
              </Floater>
              <Floater className="start-[28%] bottom-[2%] w-[9%]" depth={-30} delay={0.2}>
                <SesameSeed className="size-full" />
              </Floater>

              {/* floating glass controls */}
              <div className="absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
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
          </Tilt>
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
