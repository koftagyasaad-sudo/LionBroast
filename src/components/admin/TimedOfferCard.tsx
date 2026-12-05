"use client";

import { useEffect, useState } from "react";
import { Clock, Loader2, Play, Save, Square } from "lucide-react";
import { saveTimedOfferAction } from "@/app/admin-actions";

type Saved = { title?: string; text?: string; btnText?: string; link?: string; durationMinutes?: number; startedAt?: number; endsAt?: number };

const PRESETS = [
  { label: "30 دقيقة", min: 30 },
  { label: "ساعة", min: 60 },
  { label: "ساعتين", min: 120 },
  { label: "3 ساعات", min: 180 },
  { label: "يوم كامل", min: 1440 },
];

function parse(raw: unknown): Saved {
  try {
    if (typeof raw === "string") return JSON.parse(raw) || {};
    if (raw && typeof raw === "object") return raw as Saved;
  } catch {}
  return {};
}

function fmt(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Admin card for the timed offer popup: write the offer, pick how long it runs, start / stop it. */
export default function TimedOfferCard({ raw, onSaved }: { raw: unknown; onSaved?: () => void }) {
  const init = parse(raw);
  const [title, setTitle] = useState(init.title || "");
  const [text, setText] = useState(init.text || "");
  const [btnText, setBtnText] = useState(init.btnText || "اطلب الآن");
  const [link, setLink] = useState(init.link || "/menu");
  const [minutes, setMinutes] = useState<number>(init.durationMinutes || 60);
  const [endsAt, setEndsAt] = useState<number>(init.endsAt || 0);
  const [busy, setBusy] = useState<"" | "save" | "start" | "stop">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const running = endsAt > now;

  const run = async (action: "save" | "start" | "stop") => {
    setBusy(action);
    setMsg(null);
    try {
      const res: any = await saveTimedOfferAction({ title, text, btnText, link, durationMinutes: minutes, action });
      if (!res || res.success === false) {
        setMsg({ ok: false, text: res?.error || "تعذر الحفظ" });
      } else {
        setEndsAt(Number(res.offer?.endsAt) || 0);
        setMsg({ ok: true, text: action === "start" ? "العرض اشتغل وظهر للعملاء." : action === "stop" ? "العرض اتوقف." : "اتحفظ." });
        onSaved?.();
      }
    } catch {
      setMsg({ ok: false, text: "تعذر الاتصال بالسيرفر" });
    } finally {
      setBusy("");
    }
  };

  const field = "w-full rounded-2xl border border-line bg-surface p-3 text-xs font-bold text-ink outline-none focus:border-orange-500";

  return (
    <div className="space-y-5 rounded-3xl border border-line bg-surface-2 p-6 shadow-xl md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-0.5 text-xs font-black text-orange-500">
            <Clock className="size-3.5" />
            عرض بتايمر (بوب أب)
          </span>
          <h3 className="text-xl font-black text-ink">عرض لفترة محدودة</h3>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${running ? "bg-emerald-500/15 text-emerald-600" : "bg-black/5 text-ink-2"}`}>
          {running ? `شغال — فاضل ${fmt(endsAt - now)}` : "متوقف"}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">عنوان العرض:</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="مثال: خصم 20% على الوجبات العائلية" className={field} />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">نص الزرار:</label>
          <input value={btnText} onChange={(e) => setBtnText(e.target.value)} maxLength={30} className={field} />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">تفاصيل العرض:</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={300} className={`${field} resize-none`} />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">الزرار يودّي على:</label>
          <input value={link} onChange={(e) => setLink(e.target.value)} dir="ltr" placeholder="/menu" className={field} />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">مدة العرض (بالدقايق):</label>
          <input type="number" min={1} max={10080} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 1)} className={field} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.min}
            type="button"
            onClick={() => setMinutes(p.min)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${minutes === p.min ? "border-orange-500 bg-orange-500 text-white" : "border-line bg-surface text-ink-2 hover:text-ink"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <p className="text-[11px] font-semibold leading-relaxed text-ink-2">
        التايمر بيتحسب من السيرفر، يعني بيعدّ لكل العملاء بنفس الوقت ومش بيبدأ من الأول لو العميل قفل الموقع أو عمل ريفريش. أول ما يخلص بيختفي لوحده. أي "بدء" جديد بيشغّل العرض من أوله.
      </p>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {msg && <span className={`me-auto text-xs font-bold ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>{msg.text}</span>}
        <button type="button" disabled={!!busy} onClick={() => run("save")} className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs font-black text-ink transition hover:bg-surface-2 disabled:opacity-50">
          {busy === "save" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
          حفظ بدون تشغيل
        </button>
        {running && (
          <button type="button" disabled={!!busy} onClick={() => run("stop")} className="flex items-center gap-2 rounded-2xl bg-red-500 px-4 py-2.5 text-xs font-black text-white transition hover:bg-red-600 disabled:opacity-50">
            {busy === "stop" ? <Loader2 className="size-3.5 animate-spin" /> : <Square className="size-3.5" />}
            إيقاف العرض
          </button>
        )}
        <button type="button" disabled={!!busy} onClick={() => run("start")} className="flex items-center gap-2 rounded-2xl bg-orange-600 px-5 py-2.5 text-xs font-black text-white shadow-xl transition hover:bg-orange-500 disabled:opacity-50">
          {busy === "start" ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
          {running ? "إعادة تشغيل من الأول" : "ابدأ العرض الآن"}
        </button>
      </div>
    </div>
  );
}
