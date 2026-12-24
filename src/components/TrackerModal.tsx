"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bike, CheckCircle2, ClipboardList, CookingPot, PackageCheck, RefreshCw, RotateCcw, Wallet, X, XCircle } from "lucide-react";
import { useApp } from "@/store/app-store";
import { useDict, useWaPending } from "@/lib/hooks";
import WaConfirm from "@/components/WaConfirm";
import { money, timeAgo } from "@/lib/utils";
import { trackOrdersAction } from "@/app/actions";

interface Tracked {
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  itemsCount: number;
  deliveryZone: string;
}

const FLOW = ["PENDING", "CONFIRMED", "PREPARING", "ON_THE_WAY", "DELIVERED"];
const STEP_ICONS = [ClipboardList, CheckCircle2, CookingPot, Bike, PackageCheck];

export default function TrackerModal({ whatsapp }: { whatsapp?: string }) {
  const waiting = useWaPending();
  const setWaPending = useApp((s) => s.setWaPending);
  const open = useApp((s) => s.trackerOpen);
  const setOpen = useApp((s) => s.setTrackerOpen);
  const router = useRouter();
  const recent = useApp((s) => s.recentOrders);
  const t = useDict();
  const lang = useApp((s) => s.lang);

  const [rows, setRows] = useState<Tracked[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!recent.length) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const res = await trackOrdersAction(recent.map((r) => r.orderNumber));
      const data: Tracked[] = (res.orders as unknown as Tracked[]) || [];
      const byNum = new Map(data.map((d) => [d.orderNumber, d]));
      // the restaurant has it (or it is over): stop asking for the message
      const mine = useApp.getState().waPending;
      if (mine && byNum.has(mine.orderNumber) && byNum.get(mine.orderNumber)!.status !== "AWAITING") setWaPending(null);
      setRows(
        recent.map((r) => byNum.get(r.orderNumber) ?? {
          orderNumber: r.orderNumber,
          status: "PENDING",
          total: r.total,
          createdAt: r.createdAt,
          itemsCount: 0,
          deliveryZone: r.zone,
        }),
      );
    } finally {
      setLoading(false);
    }
  }, [recent, setWaPending]);

  useEffect(() => {
    if (!open) return;
    refresh();
    // keep the status live while the tracker is open
    const t = setInterval(refresh, 20000);
    return () => clearInterval(t);
  }, [open, refresh]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[87] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="close" onClick={() => setOpen(false)} className="absolute inset-0 bg-[#2a1203]/45 backdrop-blur-sm" />
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative max-h-[86svh] w-full max-w-lg overflow-y-auto rounded-[32px] border border-line bg-surface p-6 shadow-lg"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-extrabold">
                  <Bike className="size-5 text-brand-500" /> {t.tracker.title}
                </h2>
                <p className="mt-1 text-xs text-ink-2">{t.tracker.sub}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={refresh}
                  className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink-2 transition hover:text-brand-500"
                  aria-label="refresh"
                >
                  <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
                </button>
                <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink-2 transition hover:rotate-90" aria-label={t.misc.close}>
                  <X className="size-4.5" />
                </button>
              </div>
            </div>

            {rows.length === 0 && (
              <div className="grid place-items-center gap-3 py-12 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/icon-192.png" alt="mascot" className="size-20 rounded-2xl object-cover opacity-90" />
                <p className="text-sm font-bold text-ink-2">{t.tracker.empty}</p>
              </div>
            )}

            <div className="space-y-4">
              {rows.map((o) => {
                const cancelled = o.status === "CANCELLED" || o.status === "EXPIRED";
                const stepIdx = FLOW.indexOf(o.status);
                return (
                  <div key={o.orderNumber} className="rounded-3xl border border-line bg-surface-2/50 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono text-sm font-extrabold tracking-wide" dir="ltr">
                          {o.orderNumber}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-2">
                          {timeAgo(o.createdAt, lang)} · {o.deliveryZone}
                        </p>
                      </div>
                      <span className="flex items-center gap-1 text-sm font-extrabold text-brand-500">
                        <Wallet className="size-4" /> {money(o.total, lang)}
                      </span>
                    </div>

                    {cancelled ? (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-bold text-red-500">
                        <XCircle className="size-4" /> {t.tracker.statuses[o.status]}
                      </p>
                    ) : o.status === "AWAITING" ? (
                      waiting?.orderNumber === o.orderNumber ? (
                        <div className="mt-4 rounded-2xl bg-amber-500/10 p-4">
                          <WaConfirm order={waiting} whatsapp={whatsapp} />
                        </div>
                      ) : (
                        <p className="mt-3 rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-200">{t.tracker.statuses.AWAITING}</p>
                      )
                    ) : (
                      <div className="mt-4 flex items-center">
                        {FLOW.map((s, i) => {
                          const Icon = STEP_ICONS[i];
                          const done = i <= stepIdx;
                          const active = i === stepIdx;
                          return (
                            <div key={s} className="flex flex-1 items-center last:flex-none">
                              <div className="flex flex-col items-center gap-1">
                                <div
                                  className={`grid size-9 place-items-center rounded-full border-2 transition ${
                                    done ? "flame-badge border-transparent text-ink" : "border-line bg-surface text-ink-2"
                                  } ${active ? "ring-4 ring-brand-500/25" : ""}`}
                                >
                                  <Icon className="size-4" />
                                </div>
                                <span className={`text-[9px] font-bold leading-tight sm:text-[10px] ${done ? "text-brand-500" : "text-ink-2"}`}>
                                  {t.tracker.statuses[s]}
                                </span>
                              </div>
                              {i < FLOW.length - 1 && <div className={`mx-1 h-0.5 flex-1 rounded ${i < stepIdx ? "bg-brand-500" : "bg-line"}`} />}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {recent.find((r) => r.orderNumber === o.orderNumber)?.lines?.length ? (
                      <button
                        onClick={() => {
                          setOpen(false);
                          router.push(`/menu?again=${encodeURIComponent(o.orderNumber)}`);
                        }}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-brand-500/40 bg-brand-500/10 py-2 text-xs font-extrabold text-brand-700"
                      >
                        <RotateCcw className="size-3.5" strokeWidth={2.4} /> {lang === "ar" ? "اطلب نفس الطلب تاني" : "Order again"}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
