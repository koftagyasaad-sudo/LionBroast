"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, X } from "lucide-react";
import { adminLatestOrderAction } from "@/app/admin-actions";

const POLL_MS = 12000;
const PREF_KEY = "admin-order-alerts";

type Latest = { id: number; orderNumber: string; customerName: string; totalAmount: number; orderType: string };

/** Header bell + banner: tells the dashboard user (sound, banner, tab title, browser notification) when a new order arrives. */
export default function OrderAlerts({ onNewOrder }: { onNewOrder: () => void }) {
  const [enabled, setEnabled] = useState(true);
  const [banner, setBanner] = useState<{ latest: Latest; count: number } | null>(null);
  const [pending, setPending] = useState(0);
  const lastId = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const enabledRef = useRef(true);
  const baseTitle = useRef("");

  useEffect(() => {
    baseTitle.current = document.title;
    try {
      const v = localStorage.getItem(PREF_KEY);
      if (v === "off") {
        setEnabled(false);
        enabledRef.current = false;
      }
    } catch {}
  }, []);

  const getAudio = useCallback(() => {
    try {
      if (!audio.current) {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (AC) audio.current = new AC();
      }
      if (audio.current?.state === "suspended") void audio.current.resume();
    } catch {}
    return audio.current;
  }, []);

  // Browsers only allow sound after a tap, so unlock it on the first interaction with the page.
  useEffect(() => {
    const unlock = () => getAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [getAudio]);

  const beep = useCallback(() => {
    const ctx = getAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    [880, 1175, 880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.22);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + i * 0.22 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.22 + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + i * 0.22);
      o.stop(t0 + i * 0.22 + 0.21);
    });
  }, [getAudio]);

  const check = useCallback(async () => {
    try {
      const res: any = await adminLatestOrderAction();
      if (!res || res.success === false) return;
      setPending(res.pendingCount ?? 0);
      const latest: Latest | null = res.latest;
      if (!latest) return;
      if (lastId.current === null) {
        lastId.current = latest.id; // first read = baseline, never alert for old orders
        return;
      }
      if (latest.id > lastId.current) {
        const count = latest.id - lastId.current;
        lastId.current = latest.id;
        setBanner({ latest, count });
        onNewOrder();
        if (enabledRef.current) {
          beep();
          try {
            navigator.vibrate?.([200, 100, 200]);
          } catch {}
          try {
            if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
              new Notification("طلب جديد 🍗", {
                body: `${latest.customerName} — ${Math.round(latest.totalAmount)} ج.م (#${latest.orderNumber})`,
                icon: "/img/icon-192.png",
                tag: "new-order",
              });
            }
          } catch {}
        }
      }
    } catch {}
  }, [beep, onNewOrder]);

  useEffect(() => {
    void check();
    const id = setInterval(() => {
      if (!document.hidden || enabledRef.current) void check();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  // Tab title shows how many orders are waiting, so it is visible from other tabs too.
  useEffect(() => {
    if (!baseTitle.current) return;
    document.title = pending > 0 ? `(${pending}) طلب جديد — ${baseTitle.current.replace(/^\(\d+\)\s*طلب جديد — /, "")}` : baseTitle.current.replace(/^\(\d+\)\s*طلب جديد — /, "");
  }, [pending]);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    enabledRef.current = next;
    try {
      localStorage.setItem(PREF_KEY, next ? "on" : "off");
    } catch {}
    if (next) {
      beep(); // test sound + unlock audio
      try {
        if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
      } catch {}
    }
  };

  return (
    <>
      <button
        onClick={toggle}
        className="icon-btn relative"
        aria-label={enabled ? "إيقاف تنبيه الطلبات" : "تشغيل تنبيه الطلبات"}
        title={enabled ? "تنبيه الطلبات شغال (اضغط للإيقاف)" : "تنبيه الطلبات متوقف (اضغط للتشغيل)"}
      >
        {enabled ? <Bell className="size-4" strokeWidth={1.75} /> : <BellOff className="size-4 text-ink-2" strokeWidth={1.75} />}
        {pending > 0 && (
          <span className="absolute -end-1 -top-1 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold leading-4 text-white">
            {pending}
          </span>
        )}
      </button>

      {banner && (
        <div className="fixed inset-x-3 top-20 z-[60] mx-auto max-w-md" role="alert" dir="rtl">
          <div className="glass-strong flex items-center gap-3 rounded-3xl border border-brand-500/40 p-4 shadow-xl">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-500/15 text-brand-600">
              <Bell className="size-5 animate-pulse" strokeWidth={1.9} />
            </span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-extrabold">{banner.count > 1 ? `${banner.count} طلبات جديدة` : "طلب جديد وصل!"}</p>
              <p className="truncate text-xs font-semibold text-ink-2">
                {banner.latest.customerName} — {Math.round(banner.latest.totalAmount)} ج.م — #{banner.latest.orderNumber}
              </p>
            </div>
            <button onClick={() => setBanner(null)} className="icon-btn !size-8" aria-label="إغلاق">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
