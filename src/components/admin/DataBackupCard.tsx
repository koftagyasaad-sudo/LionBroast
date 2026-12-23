"use client";

import { useRef, useState } from "react";
import { Download, Loader2, Upload, Users } from "lucide-react";
import { adminExportDataAction, adminImportDataAction } from "@/app/admin-actions";

const FORMAT = "lionbroast-data-1";
const PARTS = ["customers", "orders"] as const;

/** Owner-only: every customer and order in one file, and putting back whatever is missing from that file. */
export default function DataBackupCard({ onRestored }: { onRestored?: () => void }) {
  const [busy, setBusy] = useState<null | "backup" | "restore">(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [progress, setProgress] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const download = async () => {
    setBusy("backup");
    setMsg(null);
    try {
      const data: Record<string, unknown[]> = { customers: [], orders: [] };
      for (const part of PARTS) {
        let after: number | null = 0;
        while (after !== null) {
          const res = await adminExportDataAction({ part, after });
          if (!res.success) throw new Error("error" in res ? res.error : "تعذر تجهيز النسخة");
          data[part].push(...res.rows);
          after = res.next;
          setProgress(`${data.customers.length} عميل، ${data.orders.length} طلب`);
        }
      }
      const blob = new Blob([JSON.stringify({ format: FORMAT, createdAt: new Date().toISOString(), ...data })], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `lionbroast-customers-orders-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setMsg({ ok: true, text: `اتنزّل الملف: ${data.customers.length} عميل و${data.orders.length} طلب. احفظه في مكان آمن لأن فيه أرقام وعناوين العملاء.` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "حصلت مشكلة أثناء النسخ" });
    } finally {
      setBusy(null);
      setProgress("");
    }
  };

  const restore = async (file: File) => {
    setMsg(null);
    let data: any = null;
    try {
      data = JSON.parse(await file.text());
    } catch {}
    if (data?.format !== FORMAT || !Array.isArray(data.customers) || !Array.isArray(data.orders)) {
      setMsg({ ok: false, text: "الملف ده مش نسخة عملاء وطلبات من الموقع." });
      return;
    }
    if (!window.confirm(`الملف فيه ${data.customers.length} عميل و${data.orders.length} طلب.\nهيترجع الناقص بس، والموجود حالياً مش هيتغير.\n\nنكمل؟`)) return;
    setBusy("restore");
    try {
      const added: Record<string, number> = { customers: 0, orders: 0 };
      for (const part of PARTS) {
        for (let i = 0; i < data[part].length; i += 200) {
          const res = await adminImportDataAction({ part, rows: data[part].slice(i, i + 200) });
          if (!res.success) throw new Error("error" in res ? res.error : "فشل الاسترجاع");
          added[part] += res.added;
          setProgress(`رجع ${added.customers} عميل، ${added.orders} طلب`);
        }
      }
      setMsg({ ok: true, text: `تم: رجع ${added.customers} عميل و${added.orders} طلب كانوا ناقصين.` });
      onRestored?.();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "حصلت مشكلة أثناء الاسترجاع" });
    } finally {
      setBusy(null);
      setProgress("");
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4 rounded-3xl border border-line bg-surface/60 p-6 md:p-8" dir="rtl">
      <div className="flex items-center gap-2.5 border-b border-line pb-3">
        <Users className="size-5 text-orange-500" />
        <div>
          <h3 className="text-base font-black">نسخة احتياطية للعملاء والطلبات</h3>
          <p className="text-[11px] text-ink-2">كل العملاء وبطاقاتهم وكل الطلبات بأصنافها. نزّلها مرة في الأسبوع واحفظها على درايف. الاسترجاع بيضيف الناقص بس.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={download} disabled={busy !== null} className="flex items-center gap-2 rounded-2xl bg-orange-600 px-5 py-2.5 text-xs font-black text-white transition hover:bg-orange-500 disabled:opacity-50">
          {busy === "backup" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} نزّل نسخة العملاء والطلبات
        </button>
        <button onClick={() => fileRef.current?.click()} disabled={busy !== null} className="flex items-center gap-2 rounded-2xl border border-line bg-ink/5 px-5 py-2.5 text-xs font-black transition hover:bg-ink/10 disabled:opacity-50">
          {busy === "restore" ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />} استرجاع الناقص من ملف
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
      </div>
      {progress && <p className="text-xs font-bold text-ink-2">{progress}</p>}
      {msg && <p className={`text-xs font-bold ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
