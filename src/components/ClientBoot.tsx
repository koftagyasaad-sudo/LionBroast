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
    const { customer, openOnboarding, waPending } = useApp.getState();
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem("vip-card-dismissed") === "1";
    } catch {}
    // Anyone who hasn't registered gets the VIP sign-up card (once per visit). Checkout already asks for the same details.
    if (!customer && !waPending && !dismissed && !pathname.startsWith("/checkout") && !pathname.startsWith("/admin")) {
      // wait until the opening animation is closed
      let t: ReturnType<typeof setTimeout> | undefined;
      const start = () => {
        t = setTimeout(() => openOnboarding("auto"), 700);
      };
      if (document.getElementById("intro")) window.addEventListener("intro-done", start, { once: true });
      else start();
      return () => {
        window.removeEventListener("intro-done", start);
        if (t) clearTimeout(t);
      };
    }
  }, [pathname]);

  return null;
}
