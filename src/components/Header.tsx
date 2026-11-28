"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Languages,
  Menu,
  Moon,
  ShoppingBag,
  Sun,
  X,
} from "lucide-react";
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
  { href: "/menu", label: "المنيو" },
  { href: "/#best", label: "الأكثر طلباً" },
  { href: "/#zones", label: "مناطق التوصيل" },
  { href: "/#contact", label: "تواصل معنا" },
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
  const logoUrl = storeData.logoUrl || storeData.logo_url || "/img/icon-512.png";
  const brandName = stripEmoji(storeData.brandNameAr || storeData.brand_name_ar || "بروست الأسد");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const count = cart.reduce((acc, it) => acc + (it.qty || 1), 0);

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
          "mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full px-3 md:px-4",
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

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="icon-btn !w-auto gap-1.5 px-3 text-xs font-bold"
            aria-label="Language"
          >
            <Languages className="size-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">{lang === "ar" ? "EN" : "ع"}</span>
          </button>

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="icon-btn"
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

          <Link href="/menu" className="btn btn-primary btn-sm hidden md:inline-flex">
            اطلب الآن
          </Link>

          <button onClick={() => setCartOpen(true)} className="icon-btn icon-btn-primary relative" aria-label="السلة">
            <ShoppingBag className="size-[18px]" strokeWidth={1.75} />
            {count > 0 && (
              <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold leading-5 text-bg ring-2 ring-bg">
                {count}
              </span>
            )}
          </button>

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
              onClick={() => {
                setMenuOpen(false);
                openPass();
              }}
              className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-500/10"
            >
              <BadgeCheck className="size-4" strokeWidth={1.75} />
              بطاقة VIP
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
