"use client";

import { useEffect, useState } from "react";
import { useApp, type WaPending } from "@/store/app-store";
import { CONFIRM_MINUTES } from "@/lib/order-status";
import { dict, type Lang } from "@/lib/i18n";

export function useLang(): Lang {
  return useApp((s) => s.lang);
}

export function useDict() {
  const lang = useApp((s) => s.lang);
  return dict[lang];
}

export function useIsAr(): boolean {
  return useApp((s) => s.lang) === "ar";
}

/** True only after client mount — protects SSR from persisted-state mismatches. */
export function useMounted(): boolean {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** The last order while it can still be confirmed on WhatsApp (one hour), otherwise null. */
export function useWaPending(): WaPending | null {
  const mounted = useMounted();
  const order = useApp((s) => s.waPending);
  const setWaPending = useApp((s) => s.setWaPending);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!order) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [order]);
  const over = Boolean(order && now - order.at >= CONFIRM_MINUTES * 60_000);
  useEffect(() => {
    if (over) setWaPending(null);
  }, [over, setWaPending]);
  return mounted && order && !over ? order : null;
}
