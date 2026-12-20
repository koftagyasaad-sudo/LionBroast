"use client";

import { useEffect } from "react";
import { tapFeedback } from "@/lib/feedback";
import { useApp } from "@/store/app-store";

const TARGET =
  'button, a[href], [role="button"], [role="tab"], summary, select, label, input[type="checkbox"], input[type="radio"]';

/** One global listener: every real tap/click on a control gives a soft click + light vibration (customer pages only). */
export default function ClickFeedback() {
  useEffect(() => {
    let last = 0;
    const onClick = (e: MouseEvent) => {
      if (useApp.getState().fxMuted) return;
      const p = window.location.pathname;
      if (p.startsWith("/admin") || p.startsWith("/staff")) return;
      const el = (e.target as Element | null)?.closest?.(TARGET) as HTMLElement | null;
      if (!el || el.closest("[data-no-fx]")) return;
      if ((el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return;
      const now = performance.now();
      if (now - last < 60) return;
      last = now;
      tapFeedback();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
