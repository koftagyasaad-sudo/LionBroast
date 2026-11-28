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

/** "عرين الأسد": branch details + delivery numbers + WhatsApp, all in one cave-shaped block. */
export function BranchInfo({ frontend, settings }: LocationBlockProps) {
  const c = read(frontend || settings || {});
  const title = c.ctaTitle && !c.ctaTitle.includes("جوعان؟") ? stripEmoji(c.ctaTitle) : "جوعان .. مستنينك في عرين الأسد";
  const sub =
    c.ctaSubtitle && !/0248813666|الخط الساخن|الخط الساخن/.test(c.ctaSubtitle)
      ? stripEmoji(c.ctaSubtitle)
      : "اطلب على واتساب لسرعة التواصل والطلبات، أو كلمنا والفرن يولّع على طول.";
  const wa = `https://wa.me/${c.whatsapp}?text=${encodeURIComponent("مرحباً بروست الأسد، أرغب في طلب أوردر دليفري")}`;
  const cell = "rounded-3xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.12]";
  const tile = "grid size-10 place-items-center rounded-2xl bg-brand-500/25 text-brand-200 ring-1 ring-brand-300/30";

  return (
    <section id="contact" className="px-3 pt-8 md:px-6" dir="rtl">
      <Reveal>
        <div className="relative mx-auto max-w-6xl drop-shadow-[0_40px_50px_rgba(60,25,0,0.35)]">
          {/* the cave: rock mass with an arched opening */}
          <div className="relative overflow-hidden rounded-b-[2.5rem] rounded-t-[5.5rem] bg-gradient-to-b from-[#1c0d04] via-[#2e1708] to-[#4a2410] md:rounded-t-[11rem]">
            {/* rock grain */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.35] mix-blend-overlay"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.2 -0.25'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
              }}
            />
            {/* warm firelight from deep inside */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(60%_80%_at_50%_100%,rgba(255,106,0,0.5),transparent)]" />
            <div className="pointer-events-none absolute left-1/2 top-[6%] size-[22rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,150,60,0.22),transparent)] blur-2xl" />
            {/* stalactites */}
            <svg aria-hidden viewBox="0 0 1200 90" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-12 w-full md:h-20">
              <path
                fill="#120802"
                d="M0 0H1200V10L1160 10 1140 52 1118 10 1060 10 1042 70 1020 10 940 10 924 40 906 10 830 10 810 84 790 10 700 10 684 46 668 10 560 10 540 62 520 10 430 10 414 38 398 10 320 10 300 76 280 10 190 10 172 44 154 10 80 10 62 58 44 10 0 10Z"
                opacity="0.85"
              />
            </svg>

            <div className="relative z-10 px-5 pb-6 pt-14 text-white md:px-10 md:pb-10 md:pt-24">
              <div className="mx-auto max-w-3xl text-center">
                <div className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-brand-500/20 ring-1 ring-brand-300/40 shadow-[0_0_60px_rgba(255,106,0,0.55)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/lion-white.webp" alt="بروست الأسد" width={64} height={64} className="size-14 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[11px] font-bold backdrop-blur">
                  <MapPin className="size-3.5" strokeWidth={2} />
                  شرفنا في فرع بروست الأسد
                </span>
                <h2 className="heading mt-3 text-3xl text-white sm:text-4xl md:text-5xl">{title}</h2>
                <p className="mx-auto mt-2 max-w-xl text-xs font-semibold leading-relaxed text-white/80 sm:text-sm">{sub}</p>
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

                <div className={cell}>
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
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm relative bg-white text-brand-700 shadow-lg transition hover:scale-[1.04] hover:bg-brand-50">
                      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-white/30" />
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
