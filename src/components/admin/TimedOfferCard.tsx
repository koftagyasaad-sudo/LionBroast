"use client";

import { useEffect, useState } from "react";
import { Clock, ImagePlus, Loader2, Play, Save, Square, Trash2 } from "lucide-react";
import { saveTimedOfferAction } from "@/app/admin-actions";

type Saved = { price?: number; title?: string; text?: string; btnText?: string; link?: string; durationMinutes?: number; startedAt?: number; endsAt?: number };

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

/** Shrinks the picked image in the browser and returns a JPEG data URL. */
function compress(file: File, maxW = 1000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const w = Math.min(maxW, img.width);
        const h = Math.round((img.height * w) / img.width);
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d")!.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function toLocalInput(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fmt(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Admin card for the timed offer popup: write the offer, pick how long it runs, start / stop it. */
export default function TimedOfferCard({ raw, image, onSaved }: { raw: unknown; image?: unknown; onSaved?: () => void }) {
  const init = parse(raw);
  const [title, setTitle] = useState(init.title || "");
  const [text, setText] = useState(init.text || "");
  const [btnText, setBtnText] = useState(init.btnText || "اطلب الآن");
  const [link, setLink] = useState(init.link || "/menu");
  const initMin = init.durationMinutes || 60;
  const [hours, setHours] = useState<number>(Math.floor(initMin / 60));
  const [mins, setMins] = useState<number>(initMin % 60);
  const minutes = Math.max(1, hours * 60 + mins);
  const [mode, setMode] = useState<"duration" | "until">("duration");
  const [until, setUntil] = useState<string>(() => toLocalInput(Date.now() + 2 * 3600_000));
  const [price, setPrice] = useState<string>(init.price ? String(init.price) : "");
  const hadImage = typeof image === "string" && (image.startsWith("data:image") || image.startsWith("/api/img"));
  const [img, setImg] = useState<string | null | undefined>(undefined); // undefined = keep what is saved, null = remove
  const shownImg = img === undefined ? (hadImage ? (image as string) : null) : img;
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
      let endsAtMs: number | undefined;
      if (action === "start" && mode === "until") {
        endsAtMs = new Date(until).getTime();
        if (!Number.isFinite(endsAtMs)) {
          setMsg({ ok: false, text: "اختار وقت الانتهاء" });
          setBusy("");
          return;
        }
      }
      const res: any = await saveTimedOfferAction({
        title,
        text,
        btnText,
        link,
        durationMinutes: minutes,
        endsAt: endsAtMs,
        price: price.trim() === "" ? null : Number(price),
        image: img,
        action,
      });
      if (!res || res.success === false) {
        setMsg({ ok: false, text: res?.error || "تعذر الحفظ" });
      } else {
        setEndsAt(Number(res.offer?.endsAt) || 0);
        setImg(undefined);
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
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">الزرار يودّي على (لو مفيش سعر):</label>
          <input value={link} onChange={(e) => setLink(e.target.value)} dir="ltr" placeholder="/menu" className={field} />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">سعر العرض (ج) — اختياري:</label>
          <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="سيبه فاضي لو العرض مجرد إعلان" className={field} />
          <p className="mt-1 text-[10px] font-semibold text-ink-2">لو كتبت سعر، زرار العرض بيضيفه للسلة على طول بالسعر ده.</p>
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold text-ink-2">صورة العرض (اختياري):</label>
          <div className="flex items-center gap-3">
            {shownImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownImg} alt="" className="size-16 rounded-2xl border border-line object-cover" />
            ) : (
              <span className="grid size-16 place-items-center rounded-2xl border border-dashed border-line text-ink-2">
                <ImagePlus className="size-5" />
              </span>
            )}
            <label className="cursor-pointer rounded-2xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink transition hover:bg-surface-2">
              {shownImg ? "تغيير الصورة" : "اختيار صورة"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    setImg(await compress(f));
                  } catch {
                    setMsg({ ok: false, text: "تعذر قراءة الصورة" });
                  }
                }}
              />
            </label>
            {shownImg && (
              <button type="button" onClick={() => setImg(null)} className="grid size-9 place-items-center rounded-full text-red-500 transition hover:bg-red-500/10" aria-label="حذف الصورة">
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { k: "duration", l: "مدة من لحظة البدء" },
            { k: "until", l: "ينتهي في وقت محدد" },
          ].map((o) => (
            <button
              key={o.k}
              type="button"
              onClick={() => setMode(o.k as "duration" | "until")}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${mode === o.k ? "border-orange-500 bg-orange-500 text-white" : "border-line bg-surface-2 text-ink-2 hover:text-ink"}`}
            >
              {o.l}
            </button>
          ))}
        </div>

        {mode === "duration" ? (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-ink-2">ساعات:</label>
                <input type="number" min={0} max={168} value={hours} onChange={(e) => setHours(Math.max(0, Number(e.target.value) || 0))} className={`${field} !w-24`} />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-ink-2">دقايق:</label>
                <input type="number" min={0} max={59} value={mins} onChange={(e) => setMins(Math.min(59, Math.max(0, Number(e.target.value) || 0)))} className={`${field} !w-24`} />
              </div>
              <span className="pb-3 text-xs font-bold text-ink-2">= {minutes} دقيقة</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.min}
                  type="button"
                  onClick={() => {
                    setHours(Math.floor(p.min / 60));
                    setMins(p.min % 60);
                  }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${minutes === p.min ? "border-orange-500 bg-orange-500/15 text-orange-600" : "border-line bg-surface-2 text-ink-2 hover:text-ink"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-ink-2">التاريخ والوقت اللي العرض ينتهي فيه:</label>
            <input type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} className={field} />
          </div>
        )}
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
