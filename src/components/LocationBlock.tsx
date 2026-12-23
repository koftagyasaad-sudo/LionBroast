"use client";

import type { ReactNode } from "react";
import { Clock, MapPin, MessageCircle, Navigation, PhoneCall } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { stripEmoji } from "@/lib/text";
import { formatPhoneDisplay, normalizeMapsUrl, waLink } from "@/lib/utils";

interface LocationBlockProps {
  frontend?: any;
  settings?: any;
}

function read(current: any) {
  return {
    address:
      current.addressAr ||
      current.address_ar ||
      "دسوق - شارع الجيش - بجوار مستشفي النيل - أمام درويش للأجهزة الكهربائية",
    workingHours: current.workingHoursAr || current.working_hours_ar || "يومياً من 10 صباحاً حتى 3 فجراً",
    hotline: current.hotline || "0248813666",
    whatsapp: current.whatsapp || "201034419424",
    branchMapsUrl: normalizeMapsUrl(current.branchMapsUrl || current.branch_maps_url) || "https://www.google.com/maps/search/?api=1&query=%D8%A8%D8%B1%D9%88%D8%B3%D8%AA+%D8%A7%D9%84%D8%A3%D8%B3%D8%AF+%D8%AF%D8%B3%D9%88%D9%82",
    ctaTitle: current.ctaTitleAr || current.cta_title_ar || "جوعان؟ الأسد مستنيك.",
    ctaSubtitle:
      current.ctaSubtitleAr ||
      current.cta_subtitle_ar ||
      "اطلب على واتساب لسرعه التواصل والطلبات – أو كلمنا على الخط الساخن والفرن يولّع على طول.",
  };
}

const OLD_CTA_TITLES = ["جوعان؟ الأسد مستنيك.", "جوعان؟ الأسد مستنيك"];
const OLD_CTA_SUBS = ["اطلب على واتساب في ٣٠ ثانية – أو كلم الخط الساخن والفرن يولّع على طول."];

/** Rocky cave mouth drawn in SVG (stretches with the block). */
function CaveArt() {
  return (
    <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <defs>
        <filter id="den-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="4" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="den-stone" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="5" seed="3" result="t" />
          <feDiffuseLighting in="t" surfaceScale="2.2" lightingColor="var(--den-light)" result="l">
            <feDistantLight azimuth="235" elevation="38" />
          </feDiffuseLighting>
          <feComposite in="l" in2="SourceGraphic" operator="in" result="lit" />
          <feBlend in="lit" in2="SourceGraphic" mode="multiply" />
        </filter>
        <linearGradient id="den-rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--den-rock-1)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--den-rock-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--den-rock-3)" }} />
        </linearGradient>
        <linearGradient id="den-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--den-in-1)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--den-in-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--den-in-3)" }} />
        </linearGradient>
      </defs>
      {/* rock mass */}
      <g filter="url(#den-rough)">
        <path
          fill="url(#den-rock)"
          style={{ filter: "var(--den-stone)" }}
          d="M-30 830 L-30 300 C0 220 40 190 80 150 C130 100 190 85 250 55 C330 18 420 30 500 10 C590 -8 690 12 780 2 C870 -4 940 28 1010 50 C1080 75 1130 120 1170 170 C1210 220 1230 270 1230 320 L1230 830 Z"
        />
        {/* opening */}
        <path
          fill="url(#den-in)"
          d="M70 830 L70 420 C70 330 110 270 170 220 C230 170 300 140 370 120 C450 98 530 86 610 84 C700 82 780 92 860 112 C940 134 1010 172 1060 230 C1110 288 1132 350 1132 420 L1132 830 Z"
        />
      </g>
      {/* stalactites hanging from the arch */}
      <g style={{ fill: "var(--den-stalac)" }} filter="url(#den-rough)">
        <path d="M300 128 L322 210 L340 122 Z" />
        <path d="M410 104 L424 160 L440 100 Z" />
        <path d="M520 90 L544 250 L566 88 Z" />
        <path d="M640 86 L652 150 L668 86 Z" />
        <path d="M760 96 L780 214 L804 100 Z" />
        <path d="M880 120 L892 170 L910 126 Z" />
      </g>
    </svg>
  );
}

const EMBERS = [8, 17, 26, 38, 47, 58, 66, 74, 83, 91];

/**
 * The den: a rocky cave mouth that keeps its proportions (it is drawn by width), with plain rock and
 * floor continuing below it, so the block can be as tall as its content.
 */
export function DenFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto max-w-6xl overflow-hidden rounded-b-[2.5rem] drop-shadow-[0_24px_40px_rgba(234,88,12,0.08)] [container-type:inline-size] dark:drop-shadow-[0_40px_50px_rgba(234,88,12,0.35)]">
      {/* rock walls + floor below the arch */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0"
        style={{
          top: "calc(56cqw)",
          background: "linear-gradient(to right, var(--den-rock-3) 0 5.8%, var(--den-in-3) 5.8% 94.2%, var(--den-rock-3) 94.2% 100%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 aspect-[3/2]"
        style={{ WebkitMaskImage: "linear-gradient(to bottom, #000 80%, transparent 100%)", maskImage: "linear-gradient(to bottom, #000 80%, transparent 100%)" }}
      >
        <CaveArt />
      </div>
      {/* fire glow along the floor */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
        style={{ background: "radial-gradient(ellipse 80% 100% at 50% 100%, rgb(255 122 26 / var(--den-fire)), transparent 70%)" }}
      />
      {/* embers drifting up from the fire */}
      {EMBERS.map((x, i) => (
        <span
          key={x}
          className="den-ember pointer-events-none absolute bottom-0 hidden size-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_3px_rgba(255,140,40,0.8)] dark:block"
          style={{ left: `${x}%`, animationDelay: `${(i * 0.7) % 5}s`, animationDuration: `${4.5 + (i % 4)}s` }}
        />
      ))}
      {/* the lion watching from the dark */}
      <div className="den-eyes pointer-events-none absolute start-[16%] hidden gap-3 dark:md:flex" style={{ top: "15cqw" }}>
        <span className="h-2 w-3.5 rounded-full bg-amber-300 shadow-[0_0_14px_4px_rgba(255,170,40,0.75)]" />
        <span className="h-2 w-3.5 rounded-full bg-amber-300 shadow-[0_0_14px_4px_rgba(255,170,40,0.75)]" />
      </div>
      {children}
    </div>
  );
}

/** Shared card look inside the den (light and dark). */
export const DEN_CELL =
  "rounded-3xl border border-line bg-white/80 p-5 shadow-sm backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-brand-300/60 dark:border-white/15 dark:bg-[#7c2d12]/45 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:border-brand-300/50 dark:hover:bg-[#7c2d12]/60";

/** Logo medallion, eyebrow, big title and the two intro lines. */
export function DenIntro({ frontend, settings }: LocationBlockProps) {
  const src = frontend || settings || {};
  const c = read(src);
  const eyebrow = stripEmoji(src.locationTitleAr || src.location_title_ar || "شرفنا في فرع بروست الأسد");
  const lead = stripEmoji(
    src.locationSubtitleAr ||
      src.location_subtitle_ar ||
      "نقدم لك أعلى جودة وأسرع خدمة تيك واي ودليفري في دسوق والمناطق المجاورة.",
  );
  const title = c.ctaTitle && !OLD_CTA_TITLES.includes(c.ctaTitle.trim()) ? stripEmoji(c.ctaTitle) : "جوعان .. مستنينك في عرين الأسد";
  const sub =
    c.ctaSubtitle && !OLD_CTA_SUBS.includes(c.ctaSubtitle.trim())
      ? stripEmoji(c.ctaSubtitle)
      : "اطلب على واتساب لسرعة التواصل والطلبات، أو كلمنا والفرن يولّع على طول.";
  return (
    <div className="mx-auto max-w-3xl text-center">
      <div className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-brand-500/25 ring-2 ring-brand-300/50 shadow-[0_0_40px_rgba(255,106,0,0.12)] md:size-24 dark:shadow-[0_0_70px_rgba(255,106,0,0.7)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" src="/img/lion-orange.webp" alt="بروست الأسد" width={80} height={80} className="size-14 object-contain md:size-16 dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" src="/img/lion-white.webp" alt="" width={80} height={80} className="hidden size-14 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] md:size-16 dark:block" />
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3.5 py-1 text-[11px] font-bold text-ink backdrop-blur dark:border-white/25 dark:bg-[#7c2d12]/40 dark:text-white">
        <MapPin className="size-3.5" strokeWidth={2} />
        {eyebrow}
      </span>
      <h2 className="heading mt-3 text-3xl text-ink sm:text-4xl dark:text-white dark:[text-shadow:0_4px_24px_rgba(255,106,0,0.45)] md:text-5xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-xs font-semibold leading-relaxed text-ink/80 sm:text-sm dark:text-white/85">{sub}</p>
      <p className="mx-auto mt-1 max-w-xl text-[11px] font-medium leading-relaxed text-ink-2 sm:text-xs dark:text-white/60">{lead}</p>
    </div>
  );
}

/** Address + map, working hours, and the main phone card with WhatsApp / call buttons. */
export function DenContactCards({ frontend, settings }: LocationBlockProps) {
  const c = read(frontend || settings || {});
  const wa = waLink(c.whatsapp, "مرحباً بروست الأسد، أرغب في طلب أوردر دليفري");
  const tile = "grid size-10 place-items-center rounded-2xl bg-brand-500/15 text-brand-600 ring-1 ring-brand-300/40 dark:bg-brand-500/25 dark:text-brand-200 dark:ring-brand-300/30";
  // clear, solid buttons: same height and weight everywhere in this block
  const btnBase =
    "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-[13px] font-extrabold shadow-md transition duration-200 hover:-translate-y-0.5 active:scale-[0.98]";
  const btnLight =
    "border border-brand-500/40 bg-white text-brand-700 hover:bg-brand-50 dark:border-white/30 dark:bg-white/10 dark:text-white dark:hover:bg-white/20";

  return (
    <div className="grid items-stretch gap-4 md:grid-cols-3">
      {/* العنوان */}
      <div className={`${DEN_CELL} flex flex-col`}>
        <div className="mb-3 flex items-center gap-3">
          <span className={tile}>
            <MapPin className="size-[18px]" strokeWidth={1.75} />
          </span>
          <h3 className="text-sm font-extrabold">العنوان واللوكيشن</h3>
        </div>
        <p className="text-sm font-semibold leading-relaxed text-ink-2 dark:text-white/80">{stripEmoji(c.address)}</p>
        <div className="mt-auto pt-5">
          <a href={c.branchMapsUrl} target="_blank" rel="noopener noreferrer" className={`${btnBase} ${btnLight}`}>
            <Navigation className="size-4" strokeWidth={2} />
            الموقع على الخريطة
          </a>
        </div>
      </div>

      {/* المواعيد */}
      <div className={`${DEN_CELL} flex flex-col`}>
        <div className="mb-3 flex items-center gap-3">
          <span className={tile}>
            <Clock className="size-[18px]" strokeWidth={1.75} />
          </span>
          <h3 className="text-sm font-extrabold">مواعيد العمل</h3>
        </div>
        <p className="text-sm font-semibold leading-relaxed text-ink-2 dark:text-white/80">{stripEmoji(c.workingHours)}</p>
        <div className="mt-auto pt-5">
          <span className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/15 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-300/25">
            <span className="size-2 animate-pulse-dot rounded-full bg-emerald-400" />
            مفتوح الآن لخدمتكم
          </span>
        </div>
      </div>

      {/* أرقام الدليفري: الكارت الرئيسي */}
      <div className="relative flex flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 p-5 text-white shadow-[0_22px_44px_-18px_rgba(234,88,12,0.75)] ring-1 ring-white/25">
        <div className="pointer-events-none absolute -start-10 -top-12 size-40 rounded-full bg-white/20 blur-3xl" />
        <div className="relative mb-3 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-white/20 text-white ring-1 ring-white/35">
            <PhoneCall className="size-[18px]" strokeWidth={1.75} />
          </span>
          <div className="leading-tight">
            <h3 className="text-sm font-extrabold">أرقام الدليفري والطلبات</h3>
            <p className="text-[11px] font-semibold text-white/80">اضغط على الرقم للاتصال</p>
          </div>
        </div>
        <a
          href={`tel:${c.hotline}`}
          dir="ltr"
          className="relative block rounded-2xl bg-black/20 px-3 py-3 text-center text-[1.7rem] font-black leading-none tracking-[0.08em] text-white tabular-nums ring-1 ring-white/20 transition hover:bg-black/30 sm:text-3xl md:text-[1.6rem] lg:text-[1.85rem]"
        >
          {formatPhoneDisplay(c.hotline)}
        </a>
        <p className="relative mt-2 text-center text-[11px] font-semibold text-white/85">توصيل سريع ساخن لحد باب بيتك في دسوق والقرى المجاورة.</p>
        <div className="relative mt-auto grid grid-cols-2 gap-2 pt-4">
          <a href={wa} target="_blank" rel="noopener noreferrer" className={`${btnBase} !px-2 bg-[#25D366] text-white ring-1 ring-white/40 hover:bg-[#1fb957]`}>
            <MessageCircle className="size-4 shrink-0" strokeWidth={2} />
            واتساب
          </a>
          <a href={`tel:${c.hotline}`} className={`${btnBase} !px-2 bg-white text-brand-700 ring-1 ring-white/60 hover:bg-brand-50`}>
            <PhoneCall className="size-4 shrink-0" strokeWidth={2} />
            اتصل الآن
          </a>
        </div>
      </div>
    </div>
  );
}

/** Contact details inside the den (kept for any page that wants it on its own). */
export function BranchInfo({ frontend, settings }: LocationBlockProps) {
  return (
    <section id="contact" className="px-3 pt-8 md:px-6" dir="rtl">
      <Reveal>
        <DenFrame>
          <div className="relative z-10 px-[8%] pb-8 pt-[26%] text-ink sm:pt-[18%] md:pb-12 md:pt-[11%]">
            <DenIntro frontend={frontend} settings={settings} />
            <div className="mt-8">
              <DenContactCards frontend={frontend} settings={settings} />
            </div>
          </div>
        </DenFrame>
      </Reveal>
    </section>
  );
}

/** WhatsApp / order call-to-action banner (lower on the page). */
export default function LocationBlock({ frontend, settings }: LocationBlockProps) {
  const c = read(frontend || settings || {});

  return (
    <section id="location" className="px-3 py-10 md:px-6" dir="rtl">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 p-8 text-white shadow-[0_30px_70px_-30px_rgba(234,88,12,0.7)] md:p-12">
          <div className="pointer-events-none absolute -end-16 -top-20 size-72 rounded-full bg-white/20 blur-3xl" />
          <div className="relative z-10 flex flex-col items-center justify-between gap-8 md:flex-row">
            <div className="max-w-xl space-y-3 text-center md:text-start">
              <span className="inline-flex items-center rounded-full border border-white/30 bg-white/15 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] backdrop-blur">
                BROAST EL-ASSAD
              </span>
              <h3 className="heading text-3xl md:text-5xl">{stripEmoji(c.ctaTitle)}</h3>
              <p className="text-sm font-medium leading-relaxed text-white/90">{stripEmoji(c.ctaSubtitle)}</p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 md:justify-start">
                <a
                  href={waLink(c.whatsapp, ("مرحباً بروست الأسد، أرغب في طلب أوردر دليفري"))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-lg bg-white text-brand-700 shadow-lg hover:bg-brand-50"
                >
                  <MessageCircle className="size-4" strokeWidth={1.9} />
                  اطلب على واتساب
                </a>
                <a href={`tel:${c.hotline}`} className="btn btn-glass-dark btn-lg">
                  <PhoneCall className="size-4" strokeWidth={1.9} />
                  <span dir="ltr">{c.hotline}</span>
                </a>
              </div>
            </div>

            <div className="glass-dark grid size-32 shrink-0 place-items-center rounded-[1.75rem] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" src="/img/lion-white.webp" alt="بروست الأسد" width={100} height={100} className="size-24 object-contain drop-shadow-[0_8px_10px_rgba(90,30,0,0.35)]" />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
