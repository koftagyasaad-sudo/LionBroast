"use client";

import Link from "next/link";
import BagIcon from "@/components/BagIcon";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BadgeCheck, Menu, Moon, Sun, UtensilsCrossed, X } from "lucide-react";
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
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const lang = useApp((s) => s.lang);
  const theme = useApp((s) => s.theme);
  const cart = useApp((s) => s.cart) || [];
  const customer = useApp((s) => s.customer);
  const setLang = useApp((s) => s.setLang);
  const setTheme = useApp((s) => s.setTheme);
  const setCartOpen = useApp((s) => s.setCartOpen);
  const setPassOpen = useApp((s) => s.setPassOpen);
  const openOnboarding = useApp((s) => s.openOnboarding);

  const storeData = frontend || settings || {};
  const logoUrl = storeData.logoUrl || storeData.logo_url || "/img/logo-sm.webp";
  const brandName = stripEmoji(storeData.brandNameAr || storeData.brand_name_ar || "بروست الأسد");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-4">
      <motion.div
        animate={{ paddingTop: scrolled ? 6 : 10, paddingBottom: scrolled ? 6 : 10 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "relative mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full px-3 md:px-4",
          scrolled ? "glass-strong" : "glass",
        )}
      >
        <Link href="/" className="group flex items-center gap-2.5 ps-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt="Broast El-Assad"
            className="size-10 rounded-full bg-white object-cover ring-1 ring-brand-500/30 transition group-hover:scale-105"
          />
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

        {/* main actions, always in the middle */}
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1 lg:static lg:translate-x-0">
          <Link href="/menu" className="btn btn-glass btn-sm !h-9 !gap-1 !px-3 !text-[11px] sm:!h-10 sm:!px-4 sm:!text-[13px]">
            <UtensilsCrossed className="hidden size-3.5 sm:block" strokeWidth={2} />
            المنيو
          </Link>
          <Link href={count > 0 ? "/checkout" : "/menu"} className="btn btn-primary btn-sm !h-9 !gap-1 !px-3 !text-[11px] sm:!h-10 sm:!px-4 sm:!text-[13px]">
            اطلب الآن
            <ArrowLeft className="hidden size-3.5 sm:block" strokeWidth={2} />
          </Link>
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
            className="icon-btn hidden sm:inline-flex"
            aria-label="تبديل المظهر"
            title="تبديل المظهر"
          >
            {mounted && theme === "dark" ? (
              <Sun className="size-[18px]" strokeWidth={1.75} />
            ) : (
              <Moon className="size-[18px]" strokeWidth={1.75} />
            )}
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
            className="glass-strong mx-auto mt-2 max-w-6xl rounded-3xl p-2 lg:hidden"
          >
            {[{ href: "/menu", label: "المنيو" }, ...LINKS].map((l) => (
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
              onClick={() => {
                setMenuOpen(false);
                openPass();
              }}
              className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-500/10"
            >
              <BadgeCheck className="size-4" strokeWidth={1.75} />
              بطاقة VIP
            </button>
            <div className="mt-1 grid grid-cols-2 gap-2 border-t border-line p-2 sm:hidden">
              <button onClick={() => setLang(lang === "ar" ? "en" : "ar")} className="rounded-2xl bg-ink/5 py-2.5 text-xs font-bold">
                {lang === "ar" ? "English" : "عربي"}
              </button>
              <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="flex items-center justify-center gap-1.5 rounded-2xl bg-ink/5 py-2.5 text-xs font-bold">
                {mounted && theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                {mounted && theme === "dark" ? "فاتح" : "داكن"}
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
