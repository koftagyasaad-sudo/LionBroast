"use client";

import { Clock, MapPin, MessageCircle, Navigation, PhoneCall } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { stripEmoji } from "@/lib/text";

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
    workingHours: current.workingHoursAr || current.working_hours_ar || "يومياً من 10 صباحا حتى 4 فجرا",
    hotline: current.hotline || "0248813666",
    whatsapp: current.whatsapp || "201034419424",
    branchMapsUrl: current.branchMapsUrl || current.branch_maps_url || "https://maps.google.com/?q=دسوق+شارع+الجيش",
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
          <feDiffuseLighting in="t" surfaceScale="2.2" lightingColor="#c98a55" result="l">
            <feDistantLight azimuth="235" elevation="38" />
          </feDiffuseLighting>
          <feComposite in="l" in2="SourceGraphic" operator="in" result="lit" />
          <feBlend in="lit" in2="SourceGraphic" mode="multiply" />
        </filter>
        <linearGradient id="den-rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b3a1c" />
          <stop offset="0.55" stopColor="#4a2610" />
          <stop offset="1" stopColor="#2c1506" />
        </linearGradient>
        <linearGradient id="den-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0402" />
          <stop offset="0.55" stopColor="#2a1206" />
          <stop offset="1" stopColor="#6a2a08" />
        </linearGradient>
        <radialGradient id="den-fire" cx="0.5" cy="1" r="0.75">
          <stop offset="0" stopColor="#ff7a1a" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#ff5a00" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ff5a00" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* rock mass */}
      <g filter="url(#den-rough)">
        <path
          fill="url(#den-rock)"
          filter="url(#den-stone)"
          d="M-30 830 L-30 300 C0 220 40 190 80 150 C130 100 190 85 250 55 C330 18 420 30 500 10 C590 -8 690 12 780 2 C870 -4 940 28 1010 50 C1080 75 1130 120 1170 170 C1210 220 1230 270 1230 320 L1230 830 Z"
        />
        {/* opening */}
        <path
          fill="url(#den-in)"
          d="M70 830 L70 420 C70 330 110 270 170 220 C230 170 300 140 370 120 C450 98 530 86 610 84 C700 82 780 92 860 112 C940 134 1010 172 1060 230 C1110 288 1132 350 1132 420 L1132 830 Z"
        />
      </g>
      <rect x="0" y="0" width="1200" height="800" fill="url(#den-fire)" />
      {/* stalactites hanging from the arch */}
      <g fill="#0d0602" filter="url(#den-rough)">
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

/** "عرين الأسد": branch details + delivery numbers + WhatsApp, all inside one rocky den. */
export function BranchInfo({ frontend, settings }: LocationBlockProps) {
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
  const wa = `https://wa.me/${c.whatsapp}?text=${encodeURIComponent("مرحباً بروست الأسد، أرغب في طلب أوردر دليفري")}`;
  const cell =
    "rounded-3xl border border-white/15 bg-[#140802]/55 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-brand-300/50 hover:bg-[#140802]/70";
  const tile = "grid size-10 place-items-center rounded-2xl bg-brand-500/25 text-brand-200 ring-1 ring-brand-300/30";
  const embers = [8, 17, 26, 38, 47, 58, 66, 74, 83, 91];

  return (
    <section id="contact" className="px-3 pt-8 md:px-6" dir="rtl">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-b-[2.5rem] drop-shadow-[0_40px_50px_rgba(60,25,0,0.4)]">
          <CaveArt />
          {/* embers drifting up from the fire */}
          {embers.map((x, i) => (
            <span
              key={x}
              className="den-ember pointer-events-none absolute bottom-0 size-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_3px_rgba(255,140,40,0.8)]"
              style={{ left: `${x}%`, animationDelay: `${(i * 0.7) % 5}s`, animationDuration: `${4.5 + (i % 4)}s` }}
            />
          ))}
          {/* the lion watching from the dark */}
          <div className="den-eyes pointer-events-none absolute start-[16%] top-[24%] hidden gap-3 md:flex">
            <span className="h-2 w-3.5 rounded-full bg-amber-300 shadow-[0_0_14px_4px_rgba(255,170,40,0.75)]" />
            <span className="h-2 w-3.5 rounded-full bg-amber-300 shadow-[0_0_14px_4px_rgba(255,170,40,0.75)]" />
          </div>

          <div className="relative z-10 px-[8%] pb-8 pt-[26%] text-white sm:pt-[18%] md:pb-12 md:pt-[11%]">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-brand-500/25 ring-2 ring-brand-300/50 shadow-[0_0_70px_rgba(255,106,0,0.7)] md:size-24">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/lion-white.webp" alt="بروست الأسد" width={80} height={80} className="size-14 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] md:size-16" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3.5 py-1 text-[11px] font-bold backdrop-blur">
                <MapPin className="size-3.5" strokeWidth={2} />
                {eyebrow}
              </span>
              <h2 className="heading mt-3 text-3xl text-white [text-shadow:0_4px_24px_rgba(255,106,0,0.45)] sm:text-4xl md:text-5xl">{title}</h2>
              <p className="mx-auto mt-3 max-w-xl text-xs font-semibold leading-relaxed text-white/85 sm:text-sm">{sub}</p>
              <p className="mx-auto mt-1 max-w-xl text-[11px] font-medium leading-relaxed text-white/60 sm:text-xs">{lead}</p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className={cell}>
                <div className="mb-3 flex items-center gap-3">
                  <span className={tile}>
                    <MapPin className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-sm font-extrabold">العنوان واللوكيشن</h3>
                </div>
                <p className="text-xs font-semibold leading-relaxed text-white/80">{stripEmoji(c.address)}</p>
                <a href={c.branchMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-glass-dark btn-sm mt-3">
                  <Navigation className="size-3.5" strokeWidth={1.9} />
                  الموقع على الخريطة
                </a>
              </div>

              <div className={cell}>
                <div className="mb-3 flex items-center gap-3">
                  <span className={tile}>
                    <Clock className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-sm font-extrabold">مواعيد العمل</h3>
                </div>
                <p className="text-xs font-semibold leading-relaxed text-white/80">{stripEmoji(c.workingHours)}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
                  <span className="size-1.5 animate-pulse-dot rounded-full bg-emerald-400" />
                  مفتوح الآن لخدمتكم
                </span>
              </div>

              <div className={`${cell} ring-1 ring-brand-400/40`}>
                <div className="mb-3 flex items-center gap-3">
                  <span className={tile}>
                    <PhoneCall className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-sm font-extrabold">أرقام الدليفري والطلبات</h3>
                </div>
                <a href={`tel:${c.hotline}`} dir="ltr" className="block text-2xl font-extrabold tracking-wide text-brand-200 transition hover:text-white">
                  {c.hotline}
                </a>
                <p className="mt-1 text-[11px] font-semibold text-white/70">توصيل سريع ساخن لحد باب بيتك في دسوق والقرى المجاورة.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm relative isolate bg-white text-brand-700 shadow-lg transition hover:scale-[1.04] hover:bg-brand-50">
                    <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-white/40" />
                    <MessageCircle className="size-3.5" strokeWidth={1.9} />
                    اطلب على واتساب
                  </a>
                  <a href={`tel:${c.hotline}`} className="btn btn-primary btn-sm">
                    <PhoneCall className="size-3.5" strokeWidth={1.9} />
                    اتصل الآن
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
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
                  href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent("مرحباً بروست الأسد، أرغب في طلب أوردر دليفري")}`}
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
              <img src="/img/lion-white.webp" alt="بروست الأسد" width={100} height={100} className="size-24 object-contain drop-shadow-[0_8px_10px_rgba(90,30,0,0.35)]" />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
