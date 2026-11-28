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

/** Branch details card — shown right under the marquee at the top of the home page. */
export function BranchInfo({ frontend, settings }: LocationBlockProps) {
  const c = read(frontend || settings || {});
  const cells = [
    {
      Icon: MapPin,
      title: "العنوان واللوكيشن",
      body: <p className="text-xs font-semibold leading-relaxed text-ink-2">{stripEmoji(c.address)}</p>,
      action: (
        <a href={c.branchMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-3">
          <Navigation className="size-3.5" strokeWidth={1.9} />
          الموقع على الخريطة
        </a>
      ),
    },
    {
      Icon: Clock,
      title: "مواعيد العمل",
      body: <p className="text-xs font-semibold leading-relaxed text-ink-2">{stripEmoji(c.workingHours)}</p>,
      action: (
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <span className="size-1.5 animate-pulse-dot rounded-full bg-emerald-500" />
          مفتوح الآن لخدمتكم
        </span>
      ),
    },
    {
      Icon: PhoneCall,
      title: "أرقام الدليفري والطلبات",
      body: (
        <>
          <div className="text-lg font-extrabold tracking-wide text-brand-700 dark:text-brand-300" dir="ltr">
            {c.hotline}
          </div>
          <p className="mt-1 text-[11px] font-semibold text-ink-2">توصيل سريع ساخن لحد باب بيتك في دسوق والقرى المجاورة.</p>
        </>
      ),
      action: (
        <a href={`tel:${c.hotline}`} className="btn btn-primary btn-sm mt-3">
          <PhoneCall className="size-3.5" strokeWidth={1.9} />
          اتصل الآن
        </a>
      ),
    },
  ];

  return (
    <section id="contact" className="px-3 pt-5 md:px-6" dir="rtl">
      <Reveal>
        <div className="glass-strong mx-auto max-w-6xl rounded-[2rem] p-5 md:p-8">
          <div className="mb-6 max-w-2xl">
            <span className="eyebrow">
              <MapPin className="size-3.5" strokeWidth={2} />
              مركز الاتصال والتواصل المباشر
            </span>
            <h2 className="heading mt-3 text-2xl sm:text-3xl md:text-4xl">شرفنا في فرع بروست الأسد</h2>
            <p className="mt-2 text-xs font-semibold leading-relaxed text-ink-2 sm:text-sm">
              نقدم لك أعلى جودة وأسرع خدمة تيك واي ودليفري في دسوق والمناطق المجاورة.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {cells.map(({ Icon, title, body, action }) => (
              <div key={title} className="rounded-3xl border border-line bg-surface/70 p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="icon-tile">
                    <Icon className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-sm font-extrabold">{title}</h3>
                </div>
                {body}
                {action}
              </div>
            ))}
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
