"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, FileSpreadsheet, MessageCircle, RotateCcw, SkipForward, Trash2, Upload } from "lucide-react";
import { isEgyptMobile, normalizeEgyptPhone, waLink } from "@/lib/utils";

type Row = { key: string; name: string; order: string; phone: string; valid: boolean };

const DEFAULT_TEMPLATE =
  "أهلاً {الاسم} 🦁\nشكراً إنك طلبت من بروست الأسد (طلب {الطلب}).\nرأيك يهمنا جداً، قيّم تجربتك من هنا في دقيقة:\n{الرابط}";
const LS = "lion-review-template";

function readSaved(): { template?: string; link?: string } {
  try {
    return JSON.parse(localStorage.getItem(LS) || "{}");
  } catch {
    return {};
  }
}

const guess = (headers: string[], words: string[]) => {
  const i = headers.findIndex((h) => words.some((w) => h.toLowerCase().includes(w)));
  return i >= 0 ? String(i) : "";
};

/** Upload a sheet (kept in the browser only, nothing is saved), write the message, then tap through the customers one by one. */
const BOX = "w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs font-semibold text-ink outline-none transition focus:border-brand-500";

function Pick({ label, v, set, optional, headers }: { label: string; v: string; set: (s: string) => void; optional?: boolean; headers: string[] }) {
  return (
    <label className="block text-[11px] font-bold text-ink-2">
      {label}
      <select className={`${BOX} mt-1`} value={v} onChange={(e) => set(e.target.value)}>
        <option value="">{optional ? "بدون" : "اختار العمود"}</option>
        {headers.map((h, i) => (
          <option key={i} value={i}>
            {h || `عمود ${i + 1}`}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function ReviewsTab() {
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [raw, setRaw] = useState<string[][]>([]);
  const [cPhone, setCPhone] = useState("");
  const [cName, setCName] = useState("");
  const [cOrder, setCOrder] = useState("");
  const [template, setTemplate] = useState(() => readSaved().template || DEFAULT_TEMPLATE);
  const [link, setLink] = useState(() => readSaved().link || "");
  const [done, setDone] = useState<Record<string, "sent" | "skip">>({});
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LS, JSON.stringify({ template, link }));
    } catch {}
  }, [template, link]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setErr("");
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, raw: false, defval: "" }) as any[][];
      const clean = rows.map((r) => r.map((c) => String(c ?? "").trim())).filter((r) => r.some(Boolean));
      if (clean.length < 2) {
        setErr("الشيت فاضي أو فيه صف واحد بس. لازم الصف الأول يكون عناوين الأعمدة.");
        return;
      }
      const h = clean[0];
      setFileName(f.name);
      setHeaders(h);
      setRaw(clean.slice(1));
      setCPhone(guess(h, ["موبايل", "تليفون", "هاتف", "رقم", "phone", "mobile", "tel"]));
      setCName(guess(h, ["اسم", "عميل", "name", "customer"]));
      setCOrder(guess(h, ["طلب", "order", "اوردر", "أوردر"]));
      setDone({});
    } catch {
      setErr("ماقدرتش أقرا الملف. ارفع ملف Excel (xlsx) أو CSV.");
    }
  };

  const rows: Row[] = useMemo(() => {
    if (cPhone === "") return [];
    const seen = new Set<string>();
    const out: Row[] = [];
    for (const r of raw) {
      let phone = normalizeEgyptPhone(String(r[Number(cPhone)] ?? ""));
      if (/^1[0125]\d{8}$/.test(phone)) phone = `0${phone}`; // Excel drops the leading zero, or +20 was used
      const valid = isEgyptMobile(phone);
      const k = valid ? phone : `bad-${out.length}`;
      if (valid && seen.has(phone)) continue;
      seen.add(phone);
      out.push({
        key: k,
        phone,
        valid,
        name: cName !== "" ? String(r[Number(cName)] ?? "") : "",
        order: cOrder !== "" ? String(r[Number(cOrder)] ?? "") : "",
      });
    }
    return out;
  }, [raw, cPhone, cName, cOrder]);

  const msgFor = (r: Row) =>
    template
      .replaceAll("{الاسم}", r.name || "يا فندم")
      .replaceAll("{الطلب}", r.order || "")
      .replaceAll("{الرابط}", link.trim());

  const todo = rows.filter((r) => r.valid && !done[r.key]);
  const valids = rows.filter((r) => r.valid).length;
  const sentCount = rows.filter((r) => done[r.key] === "sent").length;

  const open = (r: Row) => {
    window.open(waLink(r.phone, msgFor(r)), "_blank", "noopener");
    setDone((d) => ({ ...d, [r.key]: "sent" }));
  };

  const box = BOX;
  return (
    <div dir="rtl" className="space-y-6 pb-24 text-ink">
      <div className="glass rounded-3xl p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold">
          <MessageCircle className="size-5 text-brand-500" /> طلب تقييم العملاء على واتساب
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-2">
          ارفع شيت العملاء، اكتب الرسالة، وبعدين دوس زر «إرسال للتالي»: بيفتح واتساب الشغل على العميل بالرسالة جاهزة وإنت تدوس إرسال. الشيت بيتقرأ على جهازك بس ومش بيتخزن في الموقع.
          ابعت بس لعملاء طلبوا فعلاً، والرسائل الكتير لناس مش متوقعينها ممكن تعرّض الرقم للحظر.
        </p>
      </div>

      <div className="glass space-y-4 rounded-3xl p-6">
        <h3 className="text-sm font-extrabold">1) ارفع الشيت</h3>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <button onClick={() => fileRef.current?.click()} className="btn btn-glass btn-md">
          <Upload className="size-4" /> {fileName ? "غيّر الملف" : "اختار ملف Excel أو CSV"}
        </button>
        {fileName && (
          <p className="flex items-center gap-2 text-xs font-bold text-ink-2">
            <FileSpreadsheet className="size-4 text-brand-500" /> {fileName} ({raw.length} صف)
          </p>
        )}
        {err && <p className="text-xs font-bold text-red-500">{err}</p>}
        {headers.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Pick headers={headers} label="عمود رقم الموبايل (مطلوب)" v={cPhone} set={setCPhone} />
            <Pick headers={headers} label="عمود الاسم" v={cName} set={setCName} optional />
            <Pick headers={headers} label="عمود رقم الطلب" v={cOrder} set={setCOrder} optional />
          </div>
        )}
      </div>

      <div className="glass space-y-3 rounded-3xl p-6">
        <h3 className="text-sm font-extrabold">2) اكتب الرسالة</h3>
        <p className="text-[11px] text-ink-2">
          تقدر تستخدم: <code>{"{الاسم}"}</code> <code>{"{الطلب}"}</code> <code>{"{الرابط}"}</code>
        </p>
        <textarea className={`${box} min-h-32`} value={template} onChange={(e) => setTemplate(e.target.value)} />
        <input className={box} dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} placeholder="رابط التقييم (جوجل ماب أو صفحة تقييم)" />
        {rows[0]?.valid && (
          <div className="rounded-2xl bg-ink/5 p-3 text-xs leading-relaxed whitespace-pre-wrap">
            <span className="mb-1 block font-bold text-ink-2">معاينة أول عميل:</span>
            {msgFor(rows[0])}
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <div className="glass space-y-4 rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-extrabold">
              3) الإرسال: اتبعت {sentCount} من {valids} · متبقي {todo.length}
            </h3>
            <div className="flex flex-wrap gap-2">
              <button disabled={todo.length === 0} onClick={() => todo[0] && open(todo[0])} className="btn btn-primary btn-md disabled:opacity-40">
                <MessageCircle className="size-4" /> إرسال للتالي ({todo.length})
              </button>
              <button disabled={todo.length === 0} onClick={() => todo[0] && setDone((d) => ({ ...d, [todo[0].key]: "skip" }))} className="btn btn-glass btn-md disabled:opacity-40">
                <SkipForward className="size-4" /> تخطي
              </button>
              <button onClick={() => setDone({})} className="btn btn-glass btn-md">
                <RotateCcw className="size-4" /> من الأول
              </button>
            </div>
          </div>
          {rows.some((r) => !r.valid) && <p className="text-[11px] font-bold text-red-500">{rows.filter((r) => !r.valid).length} رقم مش صحيح (اتجاهلوا). الأرقام المكررة اتدمجت.</p>}
          <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto rounded-2xl border border-line">
            {rows.map((r) => (
              <li key={r.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-extrabold">{r.name || "بدون اسم"}</p>
                  <p dir="ltr" className="text-start text-ink-2">
                    {r.phone || "—"} {r.order && `· ${r.order}`}
                  </p>
                </div>
                {!r.valid ? (
                  <span className="shrink-0 rounded-full bg-red-500/10 px-2.5 py-1 font-bold text-red-500">رقم غلط</span>
                ) : done[r.key] ? (
                  <span className="flex shrink-0 items-center gap-1.5 font-bold text-emerald-600">
                    {done[r.key] === "sent" ? (
                      <>
                        <Check className="size-3.5" /> اتبعت
                      </>
                    ) : (
                      "اتخطى"
                    )}
                    <button aria-label="تراجع" onClick={() => setDone((d) => { const n = { ...d }; delete n[r.key]; return n; })} className="rounded-full p-1 text-ink-2 hover:bg-ink/5">
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                ) : (
                  <button onClick={() => open(r)} className="btn btn-glass btn-sm shrink-0">
                    إرسال
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
