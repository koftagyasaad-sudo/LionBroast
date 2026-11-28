"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Flame, ShieldCheck, Star, UtensilsCrossed } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import Tilt from "@/components/motion/Tilt";

export default function HeroSlider({ frontend, slides }: { frontend?: any; slides?: any[] }) {
  const defaultSlides = [
    {
      id: "slide-1",
      badge: "إصدار النار",
      title: "الحار اللي يولّع",
      subtitle: "ستريبس النار بغمسة الهالبينو المدخنة، خصم 20% طوال الأسبوع - جرّبها لو قدها.",
      image: frontend?.heroImage1 || "/img/hero-1.png",
      cta1Text: "تحدي النار",
      cta1Link: "/menu",
      cta2Text: "شوف المنيو",
      cta2Link: "/menu",
    },
    {
      id: "slide-2",
      badge: "وليمة العيلة",
      title: "العزومة جاهزة",
      subtitle: "١٥ قطعة بروست، بطاطس عائلية، كول سلو و٤ مشروبات. اطلبها ووصلها السكة.",
      image: frontend?.heroImage2 || "/img/hero-2.png",
      cta1Text: "اطلب الوليمة",
      cta1Link: "/menu",
      cta2Text: "شوف المنيو",
      cta2Link: "/menu",
    },
    {
      id: "slide-3",
      badge: "أقوى قرمشة",
      title: "أكبر قطعة بروست في دسوق",
      subtitle: "قرمشة وتتبيلة سرية ملهاش زي! اطلب دلوقتي واستمتع بأقوى عروض التوفير.",
      image: frontend?.heroImage3 || "/img/hero-3.png",
      cta1Text: "شوف العروض",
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
          <Tilt className="relative" max={6}>
            <motion.div
              style={reduce ? undefined : { y: imgY, scale: imgScale, rotate: imgRotate }}
              className="glass-strong relative mx-auto aspect-[5/4] w-full max-w-xl overflow-hidden rounded-[2rem] p-2.5"
            >
              <div className="relative size-full overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand-200 via-brand-100 to-white dark:from-brand-700/40 dark:via-surface-2 dark:to-surface">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current}
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0"
                  >
                    {slide.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slide.image} alt={stripEmoji(slide.title)} className="size-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10" />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* floating glass controls */}
              <div className="absolute bottom-5 start-5 z-10 flex items-center gap-2">
                <button onClick={prev} className="icon-btn size-9" aria-label="السابق">
                  <ChevronRight className="size-4" strokeWidth={2} />
                </button>
                <button onClick={next} className="icon-btn size-9" aria-label="التالي">
                  <ChevronLeft className="size-4" strokeWidth={2} />
                </button>
              </div>
              <div className="glass absolute bottom-5 end-5 z-10 flex items-center gap-1.5 rounded-full px-3 py-2">
                {currentSlides.map((s: any, i: number) => (
                  <button
                    key={s.id ?? i}
                    onClick={() => setCurrent(i)}
                    aria-label={`شريحة ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all ${i === current ? "w-6 bg-brand-500" : "w-1.5 bg-ink/25"}`}
                  />
                ))}
              </div>
            </motion.div>
          </Tilt>
        </div>
      </div>
    </section>
  );
}
