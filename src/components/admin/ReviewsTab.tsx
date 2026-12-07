"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, FileSpreadsheet, MessageCircle, RotateCcw, SkipForward, Trash2, Upload } from "lucide-react";
import { isEgyptMobile, normalizeEgyptPhone, waLink } from "@/lib/utils";

type Row = { key: string; name: string; order: string; phone: string; valid: boolean; branch: string; status: string; items: string };

const DEFAULT_TEMPLATE =
  "أهلاً {الاسم} 🦁\nشكراً إنك طلبت من {الفرع}.\nرأيك يهمنا جداً، قيّم تجربتك من هنا في دقيقة:\n{الرابط}";
const LS = "lion-review-template";

function readSaved(): { template?: string; link?: string } {
  try {
    return JSON.parse(localStorage.getItem(LS) || "{}");
  } catch {
    return {};
  }
}

/** Branch names in the restaurant system are in English; show a friendly Arabic name in the message. */
function branchName(b: string) {
  const t = b.toLowerCase();
  if (t.includes("koftagi")) return "الكفتجي";
  if (t.includes("asad")) return "بروست الأسد";
  return b;
}

/** First valid Egyptian mobile found in a cell (handles +20, spaces, dashes and several numbers in one cell). */
function firstPhone(cell: string): string {
  const flat = cell.replace(/[\s\-().]/g, "");
  const m = flat.match(/(?:\+?20|0)?1[0125]\d{8}/);
  if (!m) return "";
  const d = m[0].replace(/^\+?20/, "");
  return d.startsWith("0") ? d : `0${d}`;
}

/** Reports from the order system start with a few title lines: find the real header row. */
function findHeaderRow(rows: string[][]): number {
  const re = /phone|mobile|موبايل|تليفون|هاتف|customer|عميل|name|اسم/i;
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    if (rows[i].filter(Boolean).length >= 3 && rows[i].some((c) => re.test(c))) return i;
  }
  return 0;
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
  const [cBranch, setCBranch] = useState("");
  const [cStatus, setCStatus] = useState("");
  const [cItems, setCItems] = useState("");
  const [branchSel, setBranchSel] = useState("");
  const [skipStatus, setSkipStatus] = useState<string[]>([]);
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
      const hi = findHeaderRow(clean);
      const h = clean[hi].map((x, i) => x || `عمود ${i + 1}`);
      const body = clean.slice(hi + 1);
      setFileName(f.name);
      setHeaders(h);
      setRaw(body);
      setCPhone(guess(h, ["موبايل", "تليفون", "هاتف", "phone", "mobile", "tel"]));
      setCName(guess(h, ["عميل", "اسم", "name", "customer"]));
      setCOrder(guess(h, ["رقم الطلب", "order no", "order id", "order number", "اوردر", "أوردر"]));
      setCBranch(guess(h, ["branch", "فرع"]));
      setCItems(guess(h, ["items", "أصناف", "اصناف"]));
      const stIdx = h.findIndex((_, ci) => body.some((row) => /ممتاز|مغلق|لم يرد/.test(row[ci] ?? "")));
      setCStatus(stIdx >= 0 ? String(stIdx) : "");
      setBranchSel("");
      setSkipStatus([]);
      setDone({});
    } catch {
      setErr("ماقدرتش أقرا الملف. ارفع ملف Excel (xlsx) أو CSV.");
    }
  };

  const branches = useMemo(() => (cBranch === "" ? [] : Array.from(new Set(raw.map((r) => r[Number(cBranch)] ?? "").filter(Boolean)))), [raw, cBranch]);
  const statuses = useMemo(() => (cStatus === "" ? [] : Array.from(new Set(raw.map((r) => r[Number(cStatus)] ?? "").filter(Boolean)))), [raw, cStatus]);

  const { rows, noPhone, skipped } = useMemo(() => {
    const out: Row[] = [];
    let noPhone = 0;
    let skipped = 0;
    if (cPhone === "") return { rows: out, noPhone, skipped };
    const seen = new Set<string>();
    for (const r of raw) {
      const branch = cBranch !== "" ? String(r[Number(cBranch)] ?? "") : "";
      if (branchSel && branch !== branchSel) continue;
      const status = cStatus !== "" ? String(r[Number(cStatus)] ?? "") : "";
      const cell = String(r[Number(cPhone)] ?? "");
      if (!cell.trim()) {
        noPhone++;
        continue;
      }
      const phone = firstPhone(cell);
      if (phone && seen.has(phone)) continue;
      if (status && skipStatus.includes(status)) {
        skipped++;
        continue;
      }
      if (phone) seen.add(phone);
      const nm = cName !== "" ? String(r[Number(cName)] ?? "").trim() : "";
      out.push({
        key: phone || `bad-${out.length}`,
        phone: phone || cell,
        valid: Boolean(phone),
        name: /^[\d\s+]*$/.test(nm) ? "" : nm,
        order: cOrder !== "" ? String(r[Number(cOrder)] ?? "") : "",
        branch,
        status,
        items: cItems !== "" ? String(r[Number(cItems)] ?? "") : "",
      });
    }
    return { rows: out, noPhone, skipped };
  }, [raw, cPhone, cName, cOrder, cBranch, cStatus, cItems, branchSel, skipStatus]);

  const msgFor = (r: Row) => {
    let t = template;
    if (!r.order) t = t.replace(/\s*\(?طلب\s*\{الطلب\}\)?/g, "");
    return t
      .replaceAll("{الاسم}", r.name || "يا فندم")
      .replaceAll("{الطلب}", r.order)
      .replaceAll("{الفرع}", branchName(r.branch) || "مطعمنا")
      .replaceAll("{الأصناف}", r.items)
      .replaceAll("{الرابط}", link.trim());
  };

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
          <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Pick headers={headers} label="عمود رقم الموبايل (مطلوب)" v={cPhone} set={setCPhone} />
            <Pick headers={headers} label="عمود الاسم" v={cName} set={setCName} optional />
            <Pick headers={headers} label="عمود رقم الطلب" v={cOrder} set={setCOrder} optional />
            <Pick headers={headers} label="عمود الفرع" v={cBranch} set={setCBranch} optional />
            <Pick headers={headers} label="عمود الأصناف" v={cItems} set={setCItems} optional />
            <Pick headers={headers} label="عمود حالة اتصال سابقة" v={cStatus} set={setCStatus} optional />
          </div>
          {branches.length > 1 && (
            <label className="block text-[11px] font-bold text-ink-2">
              ابعت لفرع واحد بس (عشان رابط التقييم يبقى للفرع ده)
              <select className={`${BOX} mt-1`} value={branchSel} onChange={(e) => setBranchSel(e.target.value)}>
                <option value="">كل الفروع</option>
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {branchName(b)} ({b})
                  </option>
                ))}
              </select>
            </label>
          )}
          {statuses.length > 0 && (
            <div className="text-[11px] font-bold text-ink-2">
              استبعد اللي حالتهم:
              <div className="mt-1.5 flex flex-wrap gap-2">
                {statuses.map((st) => {
                  const on = skipStatus.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSkipStatus((v) => (on ? v.filter((x) => x !== st) : [...v, st]))}
                      className={`rounded-full border px-3 py-1 transition ${on ? "border-red-400 bg-red-500/10 text-red-500" : "border-line"}`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          </>
        )}
      </div>

      <div className="glass space-y-3 rounded-3xl p-6">
        <h3 className="text-sm font-extrabold">2) اكتب الرسالة</h3>
        <p className="text-[11px] text-ink-2">
          تقدر تستخدم: <code>{"{الاسم}"}</code> <code>{"{الفرع}"}</code> <code>{"{الأصناف}"}</code> <code>{"{الطلب}"}</code> <code>{"{الرابط}"}</code>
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
          {(noPhone > 0 || skipped > 0) && (
            <p className="text-[11px] font-bold text-ink-2">
              {noPhone > 0 && `${noPhone} طلب من غير رقم موبايل اتجاهل. `}
              {skipped > 0 && `${skipped} اتستبعدوا بسبب حالتهم.`}
            </p>
          )}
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
