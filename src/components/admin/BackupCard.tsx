"use client";

import { useRef, useState } from "react";
import { DatabaseBackup, Download, Loader2, Upload } from "lucide-react";
import {
  adminBackupAction,
  adminBackupImagesAction,
  adminRestoreAction,
  adminRestoreImagesAction,
} from "@/app/admin-actions";

type Pending = { items: string[]; settings: string[] };

/** Splits {key: image} into groups of about `max` characters, so each request stays small. */
function batches(images: Record<string, string>, max = 2_500_000): Record<string, string>[] {
  const out: Record<string, string>[] = [];
  let cur: Record<string, string> = {};
  let size = 0;
  for (const [k, v] of Object.entries(images)) {
    if (size > 0 && size + v.length > max) {
      out.push(cur);
      cur = {};
      size = 0;
    }
    cur[k] = v;
    size += v.length;
  }
  if (size > 0) out.push(cur);
  return out;
}

/**
 * Owner-only: download the menu, zones and site settings as one file, and put them back from that file.
 * Orders, customers and staff passcodes are not in the file.
 */
export default function BackupCard({ onRestored }: { onRestored?: () => void }) {
  const [withImages, setWithImages] = useState(true);
  const [busy, setBusy] = useState<null | "backup" | "restore">(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const download = async () => {
    setBusy("backup");
    setMsg(null);
    try {
      const res: any = await adminBackupAction();
      if (!res?.success || !res.backup) throw new Error(res?.error || "تعذر تجهيز النسخة");
      const itemImages: Record<string, string> = {};
      const settingImages: Record<string, string> = {};
      if (withImages) {
        let left: Pending = res.pending;
        for (let guard = 0; guard < 200 && (left.items.length || left.settings.length); guard++) {
          const part: any = await adminBackupImagesAction(left);
          if (!part?.success) throw new Error(part?.error || "تعذر تحميل الصور");
          Object.assign(itemImages, part.itemImages);
          Object.assign(settingImages, part.settingImages);
          left = part.left;
        }
      }
      const file = { ...res.backup, withImages, itemImages, settingImages };
      const blob = new Blob([JSON.stringify(file)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `lionbroast-backup-${new Date().toISOString().slice(0, 10)}${withImages ? "" : "-no-images"}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setMsg({ tone: "ok", text: `اتنزّل ملف النسخة (${(blob.size / 1024 / 1024).toFixed(1)} ميجا). احتفظ بيه على جهازك أو درايف.` });
    } catch (e: any) {
      setMsg({ tone: "err", text: e?.message || "حصلت مشكلة أثناء النسخ" });
    } finally {
      setBusy(null);
    }
  };

  const restore = async (file: File) => {
    setMsg(null);
    let data: any;
    try {
      data = JSON.parse(await file.text());
    } catch {
      setMsg({ tone: "err", text: "الملف ده مش ملف نسخة احتياطية صالح." });
      return;
    }
    if (data?.format !== "lionbroast-backup-1") {
      setMsg({ tone: "err", text: "الملف ده مش ملف نسخة احتياطية من الموقع." });
      return;
    }
    const when = data.createdAt ? new Date(data.createdAt).toLocaleString("ar-EG") : "غير معروف";
    const ok = window.confirm(
      `هترجّع المنيو ومناطق التوصيل وإعدادات الواجهة زي ما كانت في النسخة دي (${when}).\n` +
        `أي صنف أو قسم مش موجود في النسخة هيتشال، والموجود هيتكتب فوقه.\n` +
        `الطلبات والعملاء وحسابات الموظفين مش هيتأثروا.\n\nمتأكد؟`,
    );
    if (!ok) return;
    setBusy("restore");
    try {
      const { itemImages = {}, settingImages = {}, withImages: _w, ...text } = data;
      const res: any = await adminRestoreAction(text);
      if (!res?.success) throw new Error(res?.error || "فشل الاسترجاع");
      for (const group of batches(itemImages)) {
        const r: any = await adminRestoreImagesAction({ itemImages: group });
        if (!r?.success) throw new Error(r?.error || "فشل استرجاع صور المنيو");
      }
      for (const group of batches(settingImages)) {
        const r: any = await adminRestoreImagesAction({ settingImages: group });
        if (!r?.success) throw new Error(r?.error || "فشل استرجاع صور الواجهة");
      }
      setMsg({ tone: "ok", text: "تم الاسترجاع. الموقع اتحدّث بالنسخة دي." });
      onRestored?.();
    } catch (e: any) {
      setMsg({ tone: "err", text: e?.message || "حصلت مشكلة أثناء الاسترجاع" });
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="rounded-3xl border border-line bg-surface/60 p-6 md:p-8 space-y-4 backdrop-blur-xl" dir="rtl">
      <div className="flex items-center gap-2.5 border-b border-line pb-3">
        <DatabaseBackup className="size-5 text-orange-500" />
        <div>
          <h3 className="text-base font-black">نسخة احتياطية للمنيو والإعدادات</h3>
          <p className="text-[11px] text-ink-2">
            ملف فيه الأقسام والأصناف والأسعار ومناطق التوصيل وإعدادات الواجهة. الطلبات والعملاء ليهم نسخة لوحدهم فوق، وكلمات سر الموظفين مش بتتنسخ.
          </p>
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-bold">
        <input type="checkbox" checked={withImages} onChange={(e) => setWithImages(e.target.checked)} className="size-4 accent-orange-500" />
        مع الصور (حوالي 11 ميجا، بتتحسب من حصة الداتابيز الشهرية — مرة في الأسبوع كفاية)
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={download}
          disabled={busy !== null}
          className="flex items-center gap-2 rounded-2xl bg-orange-600 px-5 py-2.5 text-xs font-black text-white shadow-xl transition hover:bg-orange-500 disabled:opacity-50"
        >
          {busy === "backup" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
          <span>{busy === "backup" ? "جاري تجهيز الملف..." : "نزّل نسخة احتياطية"}</span>
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy !== null}
          className="flex items-center gap-2 rounded-2xl border border-line bg-ink/5 px-5 py-2.5 text-xs font-black transition hover:bg-ink/10 disabled:opacity-50"
        >
          {busy === "restore" ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
          <span>{busy === "restore" ? "جاري الاسترجاع..." : "استرجاع من ملف"}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void restore(f);
          }}
        />
      </div>

      {msg && (
        <p className={`rounded-2xl p-3 text-xs font-bold ${msg.tone === "ok" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-600"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
