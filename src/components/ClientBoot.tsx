"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/store/app-store";

/**
 * Bootstraps client-only behavior: html lang/dir/theme attributes,
 * service-worker registration, sign-up card after the first dish is added.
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

  // Anyone who hasn't registered gets the VIP sign-up card once per visit, right after the first dish goes in the cart:
  // the menu opens clean. Checkout already asks for the same details.
  useEffect(() => {
    if (pathname.startsWith("/checkout") || pathname.startsWith("/admin")) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const stop = useApp.subscribe((s, prev) => {
      if (!s.lastAdded || s.lastAdded.at === prev.lastAdded?.at) return;
      let dismissed = false;
      try {
        dismissed = sessionStorage.getItem("vip-card-dismissed") === "1";
      } catch {}
      if (s.customer || s.waPending || dismissed || t) return;
      t = setTimeout(() => useApp.getState().openOnboarding("auto"), 1200);
    });
    return () => {
      stop();
      if (t) clearTimeout(t);
    };
  }, [pathname]);

  return null;
}
