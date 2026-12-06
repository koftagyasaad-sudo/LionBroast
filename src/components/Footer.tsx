"use client";

import Link from "next/link";
import { Clock, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import { waLink } from "@/lib/utils";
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

  const links = [
    { href: "/", label: "الرئيسية" },
    { href: "/menu", label: "قائمة الطعام" },
    { href: "/pass", label: "كارت الولاء VIP" },
    { href: "/zones", label: "مناطق التوصيل" },
  ];

  const socials = SOCIALS.map((x) => ({ ...x, url: String(data[x.key] || "").trim() })).filter((x) => /^https?:\/\//i.test(x.url));

  return (
    <footer className="px-3 pb-6 pt-8 md:px-6" dir="rtl">
      <div className="glass-strong mx-auto max-w-6xl rounded-[2rem] p-7 md:p-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={brandName} className="size-12 rounded-full bg-white object-cover ring-1 ring-brand-500/30" />
              <div>
                <h3 className="text-xl font-extrabold">{brandName}</h3>
                <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-brand-600">BROAST EL-ASSAD</span>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-ink-2">{aboutText}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="size-3.5" strokeWidth={1.9} />
              جميع الوجبات تُحضر يومياً طازجة بأعلى معايير الجودة
            </span>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-extrabold">روابط سريعة</h4>
            <ul className="space-y-2 text-xs font-semibold text-ink-2">
              {links.map((l) => (
                <li key={l.href}>
                  {l.href === "/pass" ? (
                    <button type="button" onClick={openPass} className="transition hover:text-brand-600">
                      {l.label}
                    </button>
                  ) : (
                    <Link href={l.href} className="transition hover:text-brand-600">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            {socials.length > 0 && (
              <div className="pt-2">
                <h4 className="mb-2.5 text-sm font-extrabold">تابعنا</h4>
                <div className="flex flex-wrap gap-2">
                  {socials.map((x) => (
                    <a
                      key={x.id}
                      href={x.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={x.label}
                      title={x.label}
                      className="grid size-10 place-items-center rounded-full border border-line bg-surface text-brand-600 transition hover:-translate-y-0.5 hover:bg-brand-500 hover:text-white"
                    >
                      <SocialIcon id={x.id} className="size-[18px]" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-extrabold">تواصل معنا</h4>
            <div className="space-y-2.5 text-xs text-ink-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" strokeWidth={1.75} />
                <span>{address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-brand-600" strokeWidth={1.75} />
                <span>{workingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="size-4 shrink-0 text-brand-600" strokeWidth={1.75} />
                <a href={`tel:${hotline}`} dir="ltr" className="font-bold text-ink hover:text-brand-600">
                  {hotline}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="size-4 shrink-0 text-brand-600" strokeWidth={1.75} />
                <a
                  href={waLink(whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-brand-700 hover:underline"
                >
                  واتساب الخدمة
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-xs font-medium text-ink-2">
          <p>{copyrightText}</p>
          <p className="text-brand-700 dark:text-brand-300">{sloganText}</p>
        </div>
      </div>
    </footer>
  );
}
