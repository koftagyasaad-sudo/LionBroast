"use client";

import { useState } from "react";
import { Clock, Loader2, Save } from "lucide-react";
import { saveStoreHoursAction } from "@/app/admin-actions";
import { hoursText, parseStoreHours, storeStatus, type StoreHours } from "@/lib/store-hours";

const MODES: { id: StoreHours["mode"]; label: string; hint: string }[] = [
  { id: "auto", label: "تلقائي بالمواعيد", hint: "يفتح ويقفل لوحده" },
  { id: "busy", label: "مشغولين", hint: "بيستقبل طلبات مع تنبيه بالتأخير" },
  { id: "closed", label: "وقف الطلبات", hint: "لحد ما ترجّعه بنفسك" },
];
const input = "w-full rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-sm font-bold text-ink outline-none focus:border-orange-500";

/** Opening hours + the manual "busy / stop orders" switch. */
export default function HoursCard({ raw, onSaved }: { raw: unknown; onSaved?: () => void }) {
  const [hours, setHours] = useState<StoreHours>(() => parseStoreHours(raw));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (patch: Partial<StoreHours>) => {
    setHours((h) => ({ ...h, ...patch }));
    setMsg(null);
  };

  const save = async (next = hours) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await saveStoreHoursAction(next);
      setMsg(res.success ? { ok: true, text: "اتحفظت، والموقع كله بيعرض المواعيد دي." } : { ok: false, text: res.error });
      if (res.success) onSaved?.();
    } catch {
      setMsg({ ok: false, text: "تعذر الاتصال بالسيرفر. جرّب تاني." });
    } finally {
      setBusy(false);
    }
  };

  const now = new Date();
  const status = storeStatus(hours, now);
  return (
    <div className="space-y-5 rounded-3xl border border-line bg-surface-2 p-6 shadow-xl md:p-8" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h3 className="flex items-center gap-2 text-xl font-black">
          <Clock className="size-5 text-orange-500" /> مواعيد العمل واستقبال الطلبات
        </h3>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${status.open ? (status.busy ? "bg-amber-500/15 text-amber-700" : "bg-emerald-500/15 text-emerald-700") : "bg-red-500/15 text-red-600"}`}>
          {status.open ? (status.busy ? "فاتح (مشغولين)" : "فاتح دلوقتي") : "قافل دلوقتي"}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={busy}
            aria-pressed={hours.mode === m.id}
            onClick={() => {
              set({ mode: m.id });
              void save({ ...hours, mode: m.id });
            }}
            className={`rounded-2xl border p-3 text-start transition ${hours.mode === m.id ? "border-orange-500 bg-orange-500/10 ring-4 ring-orange-500/10" : "border-line bg-surface"}`}
          >
            <span className="block text-sm font-extrabold">{m.label}</span>
            <span className="block text-[11px] font-semibold text-ink-2">{m.hint}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["open", "بنفتح الساعة"],
            ["closeWinter", "بنقفل (الشتاء)"],
            ["closeSummer", "بنقفل (الصيف)"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="text-[11px] font-bold text-ink-2">
            {label}
            <input type="time" value={hours[k]} onChange={(e) => set({ [k]: e.target.value })} className={`${input} mt-1`} dir="ltr" />
          </label>
        ))}
      </div>
      <label className="block text-[11px] font-bold text-ink-2">
        رسالة للعميل وقت «مشغولين» أو «وقف الطلبات» (اختياري)
        <input value={hours.note} maxLength={140} onChange={(e) => set({ note: e.target.value })} placeholder="مثال: عندنا ضغط، التوصيل خلال ساعة ونص" className={`${input} mt-1`} />
      </label>
      <p className="text-xs font-semibold text-ink-2">
        بيظهر للعميل: <b className="text-ink">{hoursText(hours, now)}</b>. التحويل بين الشتاء والصيف تلقائي مع التوقيت الصيفي. وقت القفل الموقع مش بيقبل دليفري ولا تيك أواي، وحجز الترابيزة بيفضل شغال.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => save()} disabled={busy} className="flex items-center gap-2 rounded-2xl bg-orange-600 px-6 py-2.5 text-xs font-black text-white transition hover:bg-orange-500 disabled:opacity-50">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} حفظ المواعيد
        </button>
        {msg && <span className={`text-xs font-bold ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}
