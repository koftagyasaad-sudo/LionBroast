"use client";

import Link from "next/link";
import { ArrowUp, ChevronLeft, Crown, ShieldCheck } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import { DEN_CELL, DenContactCards, DenFrame, DenIntro } from "@/components/LocationBlock";
import { SOCIALS, SocialIcon } from "@/components/SocialIcons";
import { useApp } from "@/store/app-store";

export default function Footer({ frontend, settings }: { frontend?: any; settings?: any }) {
  const data = frontend || settings || {};
  const customer = useApp((s) => Boolean(s.customer || s.customerCode));
  const setPassOpen = useApp((s) => s.setPassOpen);
  const openOnboarding = useApp((s) => s.openOnboarding);
  // the loyalty card has no page of its own: open the card (or sign-up) like the header button does
  const openPass = () => {
    if (customer) setPassOpen(true);
    else openOnboarding("pass");
  };
  const brandName = stripEmoji(data.brandNameAr || data.brand_name_ar || "بروست الأسد");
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
    { href: "/best", label: "الأكثر طلباً" },
    { href: "/zones", label: "مناطق التوصيل" },
    { href: "/pass", label: "كارت الولاء VIP" },
    { href: "/privacy", label: "سياسة الخصوصية" },
  ];

  const socials = SOCIALS.map((x) => ({ ...x, url: String(data[x.key] || "").trim() })).filter((x) => /^https?:\/\//i.test(x.url));

  const linkCls =
    "group flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-white/70 px-4 py-3 text-start text-xs font-extrabold text-ink transition hover:-translate-y-0.5 hover:border-brand-400/60 hover:bg-brand-50 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20";
  const chev = "size-3.5 text-ink-2 transition group-hover:text-brand-600 dark:text-white/50 dark:group-hover:text-brand-200";

  return (
    <footer id="contact" className="px-3 pb-6 pt-10 md:px-6" dir="rtl">
      <DenFrame>
        <div className="relative z-10 px-[8%] pb-6 pt-[26%] text-ink sm:pt-[18%] md:pt-[11%]">
          <DenIntro frontend={data} settings={data} />
          <div className="mt-8">
            <DenContactCards frontend={data} settings={data} />
          </div>

          {/* عن المطعم + روابط + سوشيال */}
          <div className={`${DEN_CELL} mt-4 grid gap-6 md:grid-cols-2 md:gap-8 md:p-6`}>
            <div className="space-y-4">
              <div className="leading-tight">
                <h3 className="text-xl font-black">{brandName}</h3>
                <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-brand-600 dark:text-brand-200">BROAST EL-ASSAD</span>
              </div>
              <p className="max-w-md text-[13px] leading-relaxed text-ink-2 dark:text-white/75">{aboutText}</p>
              <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500/15 px-3.5 py-2 text-xs font-bold leading-snug text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-300/25">
                <ShieldCheck className="size-4 shrink-0" strokeWidth={1.9} />
                جميع الوجبات تُحضر يومياً طازجة بأعلى معايير الجودة
              </span>
              {socials.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="me-1 text-xs font-extrabold text-ink-2 dark:text-white/70">تابعنا</span>
                  {socials.map((x) => (
                    <a
                      key={x.id}
                      href={x.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={x.label}
                      title={x.label}
                      className="grid size-11 place-items-center rounded-full border border-line bg-white text-brand-600 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500 hover:bg-brand-500 hover:text-white dark:border-white/20 dark:bg-white/10 dark:text-brand-200"
                    >
                      <SocialIcon id={x.id} className="size-[18px]" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-3 flex items-center gap-2 text-sm font-extrabold">
                <span className="h-4 w-1 rounded-full bg-brand-500" />
                روابط سريعة
              </h4>
              <ul className="grid grid-cols-2 gap-2">
                {links.map((l) => (
                  <li key={l.href} className="[&:last-child:nth-child(odd)]:col-span-2">
                    {l.href === "/pass" ? (
                      <button type="button" onClick={openPass} className={linkCls}>
                        <span className="inline-flex items-center gap-1.5">
                          <Crown className="size-3.5 text-amber-500" strokeWidth={2} />
                          {l.label}
                        </span>
                        <ChevronLeft className={chev} strokeWidth={2} />
                      </button>
                    ) : (
                      <Link href={l.href} className={linkCls}>
                        {l.label}
                        <ChevronLeft className={chev} strokeWidth={2} />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* الشريط السفلي */}
        <div className="relative z-10 flex flex-col items-center gap-3 border-t border-line px-[8%] py-4 text-center text-xs font-medium text-ink-2 md:flex-row md:justify-between md:text-start dark:border-white/20 dark:text-white/70">
          <p>{copyrightText}</p>
          <p className="font-bold text-brand-700 dark:text-brand-200">{sloganText}</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3.5 py-1.5 font-bold text-ink transition hover:border-brand-500 hover:bg-brand-500 hover:text-white dark:border-white/20 dark:bg-white/10 dark:text-white"
          >
            <ArrowUp className="size-3.5" strokeWidth={2} />
            للأعلى
          </button>
        </div>
      </DenFrame>
    </footer>
  );
}
