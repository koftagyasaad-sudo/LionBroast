"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/store/app-store";

/**
 * Bootstraps client-only behavior: html lang/dir/theme attributes,
 * service-worker registration, first-visit onboarding trigger.
 */
export default function ClientBoot() {
  const lang = useApp((s) => s.lang);
  const theme = useApp((s) => s.theme);
  const pathname = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("dark", theme === "dark");
    html.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const { onboarded, openOnboarding } = useApp.getState();
    // Checkout already asks for the same details; don't interrupt it.
    // On the home page the lion gate shows its own sign-up card first.
    let gatePending = false;
    try {
      gatePending = pathname === "/" && sessionStorage.getItem("lion-gate-v1") !== "1" && !location.search.includes("nointro");
    } catch {}
    if (!onboarded && !gatePending && !pathname.startsWith("/checkout")) {
      const t = setTimeout(() => openOnboarding("auto"), 1400);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  return null;
}
