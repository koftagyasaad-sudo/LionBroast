"use client";

import Link from "next/link";
import { ArrowUp, ChevronLeft, Clock, Crown, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import { formatPhoneDisplay, normalizeMapsUrl, waLink } from "@/lib/utils";
import { SOCIALS, SocialIcon } from "@/components/SocialIcons";
import { useApp } from "@/store/app-store";

export default function Footer({ frontend, settings }: { frontend?: any; settings?: any }) {
  const data = frontend || settings || {};
  const customer = useApp((s) => s.customer);
  const setPassOpen = useApp((s) => s.setPassOpen);
  const openOnboarding = useApp((s) => s.openOnboarding);
  // the loyalty card has no page of its own: open the card (or sign-up) like the header button does
  const openPass = () => {
    if (customer) setPassOpen(true);
    else openOnboarding("pass");
  };
  const logoUrl = data.logoUrl || data.logo_url || "/img/logo-sm.webp";
  const brandName = stripEmoji(data.brandNameAr || data.brand_name_ar || "بروست الأسد");
  const address = stripEmoji(
    data.addressAr || data.address_ar || "دسوق - شارع الجيش - بجوار مستشفي النيل - أمام درويش للأجهزة الكهربائية",
  );
  const workingHours = stripEmoji(data.workingHoursAr || data.working_hours_ar || "يومياً من 10 صباحا حتى 4 فجرا");
  const hotline = data.hotline || "0248813666";
  const whatsapp = String(data.whatsapp || "201034419424");
  const aboutText = stripEmoji(
    data.footerAboutAr ||
      data.footer_about_ar ||
      "مطعم بروست الأسد - يقدم أفضل الوجبات السريعة والبروست المقرمش في دسوق بأعلى جودة وأفضل سعر.",
  );
  const copyrightText = stripEmoji(data.footerCopyrightAr || data.footer_copyright_ar || "© 2026 بروست الأسد . جميع الحقوق محفوظة.");
  const sloganText = stripEmoji(data.footerSloganAr || data.footer_slogan_ar || "توصيل سريع داخل دسوق • طعم أسدي أصلي");

  const mapsUrl =
    normalizeMapsUrl(data.branchMapsUrl || data.branch_maps_url) ||
    "https://www.google.com/maps/search/?api=1&query=%D8%A8%D8%B1%D9%88%D8%B3%D8%AA+%D8%A7%D9%84%D8%A3%D8%B3%D8%AF+%D8%AF%D8%B3%D9%88%D9%82";

  const links = [
    { href: "/", label: "الرئيسية" },
    { href: "/menu", label: "قائمة الطعام" },
    { href: "/best", label: "الأكثر طلباً" },
    { href: "/zones", label: "مناطق التوصيل" },
    { href: "/contact", label: "تواصل معنا" },
    { href: "/pass", label: "كارت الولاء VIP" },
  ];

  const socials = SOCIALS.map((x) => ({ ...x, url: String(data[x.key] || "").trim() })).filter((x) => /^https?:\/\//i.test(x.url));

  const linkCls =
    "group flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-white/85 transition hover:border-brand-400/60 hover:bg-brand-500/15 hover:text-white";
  const rowCls =
    "group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 transition hover:border-brand-400/50 hover:bg-white/10";
  const tileCls = "grid size-10 shrink-0 place-items-center rounded-xl bg-brand-500/20 text-brand-300 ring-1 ring-brand-400/30";

  return (
    <footer className="px-3 pb-6 pt-10 md:px-6" dir="rtl">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#2e1004] via-[#210b03] to-[#130602] text-white shadow-[0_30px_70px_-30px_rgba(120,40,0,0.7)] ring-1 ring-white/10">
        {/* thin fire line on top + soft glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-brand-500 to-transparent" />
        <div className="pointer-events-none absolute -top-24 start-1/4 size-72 rounded-full bg-brand-500/20 blur-3xl" />

        <div className="relative grid gap-10 p-6 md:grid-cols-12 md:gap-8 md:p-10">
          {/* العلامة */}
          <div className="space-y-5 md:col-span-5">
            <div className="flex items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={brandName} className="size-14 rounded-full bg-white object-cover ring-2 ring-brand-400/60" />
              <div className="leading-tight">
                <h3 className="text-2xl font-black">{brandName}</h3>
                <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-brand-300">BROAST EL-ASSAD</span>
              </div>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-white/70">{aboutText}</p>
            <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-400/10 px-3.5 py-2 text-xs font-bold leading-snug text-emerald-300 ring-1 ring-emerald-300/25">
              <ShieldCheck className="size-4 shrink-0" strokeWidth={1.9} />
              جميع الوجبات تُحضر يومياً طازجة بأعلى معايير الجودة
            </span>
            {socials.length > 0 && (
              <div>
                <h4 className="mb-2.5 text-xs font-extrabold text-white/60">تابعنا على</h4>
                <div className="flex flex-wrap gap-2">
                  {socials.map((x) => (
                    <a
                      key={x.id}
                      href={x.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={x.label}
                      title={x.label}
                      className="grid size-11 place-items-center rounded-full border border-white/15 bg-white/5 text-brand-300 transition hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-500 hover:text-white"
                    >
                      <SocialIcon id={x.id} className="size-[18px]" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* الروابط */}
          <div className="md:col-span-3">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-extrabold">
              <span className="h-4 w-1 rounded-full bg-brand-500" />
              روابط سريعة
            </h4>
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-1">
              {links.map((l) => (
                <li key={l.href}>
                  {l.href === "/pass" ? (
                    <button type="button" onClick={openPass} className={`${linkCls} w-full text-start`}>
                      <span className="inline-flex items-center gap-1.5">
                        <Crown className="size-3.5 text-amber-300" strokeWidth={2} />
                        {l.label}
                      </span>
                      <ChevronLeft className="size-3.5 text-white/40 transition group-hover:text-brand-300" strokeWidth={2} />
                    </button>
                  ) : (
                    <Link href={l.href} className={linkCls}>
                      {l.label}
                      <ChevronLeft className="size-3.5 text-white/40 transition group-hover:text-brand-300" strokeWidth={2} />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* التواصل */}
          <div className="md:col-span-4">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-extrabold">
              <span className="h-4 w-1 rounded-full bg-brand-500" />
              تواصل معنا
            </h4>
            <div className="space-y-2.5">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={rowCls}>
                <span className={tileCls}>
                  <MapPin className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold text-white/50">العنوان (اضغط للخريطة)</span>
                  <span className="block text-xs font-bold leading-relaxed text-white/90">{address}</span>
                </span>
              </a>
              <div className={rowCls}>
                <span className={tileCls}>
                  <Clock className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold text-white/50">مواعيد العمل</span>
                  <span className="block text-xs font-bold text-white/90">{workingHours}</span>
                </span>
              </div>
              <a href={`tel:${hotline}`} className={rowCls}>
                <span className={tileCls}>
                  <Phone className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold text-white/50">الدليفري والطلبات</span>
                  <span dir="ltr" className="block text-start text-lg font-black tracking-[0.08em] tabular-nums text-white">
                    {formatPhoneDisplay(hotline)}
                  </span>
                </span>
              </a>
              <a
                href={waLink(whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-sm font-extrabold text-white shadow-lg ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:bg-[#1fb957]"
              >
                <MessageCircle className="size-[18px]" strokeWidth={2} />
                كلمنا على واتساب
              </a>
            </div>
          </div>
        </div>

        {/* الشريط السفلي */}
        <div className="relative flex flex-col items-center gap-3 border-t border-white/10 bg-black/20 px-6 py-4 text-center text-xs font-medium text-white/60 md:flex-row md:justify-between md:px-10 md:text-start">
          <p>{copyrightText}</p>
          <p className="font-bold text-brand-300">{sloganText}</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-bold text-white/80 transition hover:border-brand-400 hover:bg-brand-500 hover:text-white"
          >
            <ArrowUp className="size-3.5" strokeWidth={2} />
            للأعلى
          </button>
        </div>
      </div>
    </footer>
  );
}
