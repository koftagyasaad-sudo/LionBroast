"use client";

import Link from "next/link";
import BagIcon from "@/components/BagIcon";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, House, Menu, Moon, Sun, UtensilsCrossed, Volume2, VolumeX, X } from "lucide-react";
import { tapFeedback } from "@/lib/feedback";
import { imgAt } from "@/lib/img-width";
import { useApp } from "@/store/app-store";
import { useMounted } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { stripEmoji } from "@/lib/text";

interface HeaderProps {
  settings?: any;
  frontend?: any;
  promo?: any;
}

const LINKS = [
  { href: "/best", label: "الأكثر طلباً" },
  { href: "/zones", label: "مناطق التوصيل" },
  { href: "/contact", label: "تواصل معنا" },
];

export default function Header({ settings, frontend }: HeaderProps) {
  const mounted = useMounted();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const lang = useApp((s) => s.lang);
  const theme = useApp((s) => s.theme);
  const cart = useApp((s) => s.cart) || [];
  const customer = useApp((s) => Boolean(s.customer || s.customerCode));
  const setLang = useApp((s) => s.setLang);
  const setTheme = useApp((s) => s.setTheme);
  const fxMuted = useApp((s) => s.fxMuted);
  const setFxMuted = useApp((s) => s.setFxMuted);
  const toggleFx = () => {
    if (fxMuted) tapFeedback();
    setFxMuted(!fxMuted);
  };
  const setCartOpen = useApp((s) => s.setCartOpen);
  const setPassOpen = useApp((s) => s.setPassOpen);
  const openOnboarding = useApp((s) => s.openOnboarding);

  const storeData = frontend || settings || {};
  const logo = String(storeData.logoUrl || storeData.logo_url || "/img/logo-sm.webp");
  const logoUrl = logo === "/img/icon-512.png" ? "/img/icon-192.png" : imgAt(logo, 256); // shown at 40 px
  const brandName = stripEmoji(storeData.brandNameAr || storeData.brand_name_ar || "بروست الأسد");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setAway(window.scrollY > 140);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const count = cart.reduce((acc, it) => acc + (it.qty || 1), 0);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (count > 0) setBump((b) => b + 1);
  }, [count]);

  const openPass = () => {
    if (customer) setPassOpen(true);
    else openOnboarding("pass");
  };

  // On the menu the top bar slides away once you scroll down; the logo button + sections bar take over (see MenuExplorer).
  const hideBar = away && Boolean(pathname?.startsWith("/menu")) && !menuOpen;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-300 md:px-6 md:pt-4",
        hideBar && "pointer-events-none -translate-y-[140%]",
      )}
    >
      <motion.div
        animate={{ paddingTop: scrolled ? 6 : 10, paddingBottom: scrolled ? 6 : 10 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "relative mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full px-3 md:px-4",
          scrolled ? "glass-strong" : "glass",
        )}
      >
        <Link href="/" className="group flex items-center gap-2.5 ps-1" aria-label="الرئيسية">
          <span className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Broast El-Assad"
              className="size-10 rounded-full bg-white object-cover ring-1 ring-brand-500/30 transition group-hover:scale-105"
            />
            <span className="absolute -bottom-1 -end-1 grid size-[18px] place-items-center rounded-full bg-brand-500 text-white ring-2 ring-white">
              <House className="size-2.5" strokeWidth={2.6} />
            </span>
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-[15px] font-extrabold tracking-tight">{brandName}</span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.3em] text-brand-600">Broast El-Assad</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2 text-[13px] font-semibold text-ink-2 transition hover:bg-brand-500/10 hover:text-brand-700"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Menu / Order: one segmented control blended into the bar */}
        <div className="flex flex-1 justify-center lg:flex-none">
          <div className="flex items-center rounded-full bg-brand-500/[0.08] p-1 ring-1 ring-brand-500/15">
            <Link
              href="/menu"
              className={cn(
                "flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12px] font-extrabold transition sm:px-4 sm:text-[13px]",
                pathname?.startsWith("/menu") ? "bg-surface text-brand-700 shadow-sm" : "text-ink hover:text-brand-700",
              )}
            >
              <UtensilsCrossed className="hidden size-3.5 text-brand-600 min-[400px]:block" strokeWidth={2} />
              المنيو
            </Link>
            <span className="h-4 w-px bg-brand-500/25" />
            <Link
              href={count > 0 ? "/checkout" : "/menu"}
              className={cn(
                "relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12px] font-extrabold text-brand-700 transition hover:bg-surface/70 sm:px-4 sm:text-[13px]",
                pathname?.startsWith("/checkout") && "bg-surface shadow-sm",
              )}
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-brand-500" />
              </span>
              اطلب الآن
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="icon-btn hidden !w-auto px-3.5 text-xs font-bold sm:inline-flex"
            aria-label="Language"
          >
            {lang === "ar" ? "EN" : "عربي"}
          </button>

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="icon-btn !size-8 sm:!size-10"
            aria-label="تبديل المظهر"
            title="تبديل المظهر"
          >
            {mounted && theme === "dark" ? (
              <Sun className="size-[18px]" strokeWidth={1.75} />
            ) : (
              <Moon className="size-[18px]" strokeWidth={1.75} />
            )}
          </button>

          <button onClick={toggleFx} className="icon-btn hidden !size-10 sm:inline-flex" aria-label="الصوت والاهتزاز" title={mounted && fxMuted ? "تشغيل صوت الضغط" : "كتم صوت الضغط"}>
            {mounted && fxMuted ? <VolumeX className="size-[18px]" strokeWidth={1.75} /> : <Volume2 className="size-[18px]" strokeWidth={1.75} />}
          </button>

          <button onClick={openPass} className="icon-btn hidden !w-auto gap-1.5 px-3.5 text-xs font-bold sm:inline-flex">
            <BadgeCheck className="size-4 text-brand-600" strokeWidth={1.75} />
            <span>بطاقة VIP</span>
          </button>

          <motion.button
            key={bump}
            initial={bump > 1 ? { scale: 0.8, rotate: -12 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 12 }}
            onClick={() => setCartOpen(true)}
            className="icon-btn icon-btn-primary relative"
            aria-label="السلة"
            data-cart-target
          >
            <BagIcon className="size-[21px]" />
            {count > 0 && (
              <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold leading-5 text-bg ring-2 ring-bg">
                {count}
              </span>
            )}
          </motion.button>

          <button onClick={() => setMenuOpen((v) => !v)} className="icon-btn lg:hidden" aria-label="القائمة">
            {menuOpen ? <X className="size-5" strokeWidth={1.75} /> : <Menu className="size-5" strokeWidth={1.75} />}
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.25 }}
            className="mx-auto mt-2 max-w-6xl rounded-3xl border border-line bg-surface p-2 shadow-2xl lg:hidden"
          >
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-2xl px-4 py-3 text-sm font-semibold hover:bg-brand-500/10"
              >
                {l.label}
              </Link>
            ))}
            <button
              onClick={toggleFx}
              className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold hover:bg-brand-500/10 sm:hidden"
            >
              {mounted && fxMuted ? <VolumeX className="size-4" strokeWidth={1.75} /> : <Volume2 className="size-4" strokeWidth={1.75} />}
              {mounted && fxMuted ? "تشغيل صوت واهتزاز الضغط" : "كتم صوت واهتزاز الضغط"}
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                openPass();
              }}
              className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-500/10"
            >
              <BadgeCheck className="size-4" strokeWidth={1.75} />
              بطاقة VIP
            </button>
            <button
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="block w-full rounded-2xl px-4 py-3 text-start text-sm font-semibold hover:bg-brand-500/10 sm:hidden"
            >
              {lang === "ar" ? "English" : "عربي"}
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
