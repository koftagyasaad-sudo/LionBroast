"use client";

import { useState } from "react";
import { Coins, Loader2, Save } from "lucide-react";
import { saveLoyaltyRuleAction } from "@/app/admin-actions";
import { EGP_PER_POINT, parseLoyalty, type LoyaltyRule } from "@/lib/loyalty";

const input = "mt-1 w-full rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-sm font-bold outline-none focus:border-orange-500";

/** Owner only: what loyalty points are worth. */
export default function LoyaltyCard({ raw, onSaved }: { raw: unknown; onSaved?: () => void }) {
  const [rule, setRule] = useState<LoyaltyRule>(() => parseLoyalty(raw));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const back = Math.round((rule.value / (rule.points * EGP_PER_POINT)) * 1000) / 10;

  const save = async () => {
    setBusy(true);
    const res = await saveLoyaltyRuleAction(rule).catch(() => null);
    setBusy(false);
    setMsg(res?.success ? { ok: true, text: "اتحفظ" } : { ok: false, text: res && "error" in res ? res.error : "تعذر الاتصال بالسيرفر." });
    if (res?.success) {
      setRule(res.rule);
      onSaved?.();
    }
  };

  return (
    <div className="space-y-4 rounded-3xl border border-line bg-surface-2 p-6 shadow-xl md:p-8" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h3 className="flex items-center gap-2 text-xl font-black"><Coins className="size-5 text-orange-500" /> صرف نقاط الولاء</h3>
        <label className="flex items-center gap-2 text-xs font-extrabold">
          <input type="checkbox" checked={rule.enabled} onChange={(e) => setRule({ ...rule, enabled: e.target.checked })} className="size-4 accent-orange-500" /> شغال
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-[11px] font-bold text-ink-2">كل كام نقطة<input type="number" min={10} value={rule.points} onChange={(e) => setRule({ ...rule, points: Number(e.target.value) })} className={input} /></label>
        <label className="text-[11px] font-bold text-ink-2">خصمهم كام جنيه<input type="number" min={1} value={rule.value} onChange={(e) => setRule({ ...rule, value: Number(e.target.value) })} className={input} /></label>
      </div>
      <p className="text-xs font-semibold leading-relaxed text-ink-2">
        العميل بياخد نقطة على كل {EGP_PER_POINT} ج.م من طلب اتسلّم. يعني بيشتري بـ {(rule.points * EGP_PER_POINT).toLocaleString("en-US")} ج.م ويرجعله {rule.value} ج.م{Number.isFinite(back) ? ` (${back}%)` : ""}. لو الطلب اتلغى النقاط بترجعله لوحدها.
      </p>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="flex items-center gap-2 rounded-2xl bg-orange-600 px-6 py-2.5 text-xs font-black text-white hover:bg-orange-500 disabled:opacity-50">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} حفظ
        </button>
        {msg && <span className={`text-xs font-bold ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}
