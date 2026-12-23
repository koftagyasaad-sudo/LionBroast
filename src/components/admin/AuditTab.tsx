"use client";

import { useCallback, useEffect, useState } from "react";
import { History, Loader2 } from "lucide-react";
import { adminAuditAction } from "@/app/admin-actions";

type Row = { id: number; at: string; actor: string; action: string; detail: string };
const when = new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Owner only: who changed what, newest first. */
export default function AuditTab() {
  const [rows, setRows] = useState<Row[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (before?: number) => {
    setBusy(true);
    const res = await adminAuditAction(before).catch(() => null);
    setBusy(false);
    if (!res?.success) return setError(res && "error" in res ? res.error : "تعذر الاتصال بالسيرفر.");
    setError("");
    setRows((p) => (before ? [...p, ...res.rows] : res.rows));
    setMore(res.more);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4" dir="rtl">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><History className="size-6 text-orange-500" /> سجل التعديلات</h1>
        <p className="mt-1 text-xs font-semibold text-ink-2">مين غيّر إيه وإمتى، لآخر 90 يوم. المالك بس اللي بيشوف الصفحة دي.</p>
      </div>
      {error && <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-xs font-bold text-red-600">{error}</p>}
      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-3 text-sm">
            <span className="w-24 shrink-0 truncate font-extrabold text-brand-600">{r.actor}</span>
            <span className="font-extrabold">{r.action}</span>
            <span className="min-w-0 flex-1 break-words text-ink-2">{r.detail}</span>
            <time className="text-[11px] font-semibold text-ink-2" dateTime={r.at}>{when.format(new Date(r.at))}</time>
          </li>
        ))}
        {!busy && !error && rows.length === 0 && <li className="px-4 py-12 text-center text-sm text-ink-2">لسه مفيش تعديلات. أي تغيير من دلوقتي هيتسجل هنا.</li>}
      </ul>
      {busy && <Loader2 className="mx-auto size-6 animate-spin text-orange-500" />}
      {more && !busy && <button onClick={() => load(rows[rows.length - 1]?.id)} className="w-full rounded-2xl border border-line bg-surface py-3 text-xs font-extrabold hover:bg-brand-500/10">حمّل الأقدم</button>}
    </div>
  );
}
