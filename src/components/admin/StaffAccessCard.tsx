"use client";

import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { setStaffPasscodeAction } from "@/app/admin-actions";

/** Owner-only: set or remove the passcode of the orders-only staff account. */
export default function StaffAccessCard({ enabled, onChanged }: { enabled: boolean; onChanged?: () => void }) {
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async (value: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const res: any = await setStaffPasscodeAction(value);
      if (res?.success) {
        setPass("");
        setMsg(res.enabled ? "تم الحفظ. الموظف يدخل من نفس صفحة الأدمن بكلمة السر دي." : "تم إيقاف حساب الموظف.");
        onChanged?.();
      } else setMsg(res?.error || "حصلت مشكلة، جرّب تاني.");
    } catch {
      setMsg("تعذر الاتصال بالسيرفر.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass rounded-[1.75rem] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-extrabold">
          <KeyRound className="size-4 text-brand-600" />
          حساب موظف الطلبات
        </h3>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${enabled ? "bg-emerald-500/15 text-emerald-600" : "bg-ink/5 text-ink-2"}`}>
          {enabled ? "مفعّل" : "غير مفعّل"}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
        الموظف بيدخل من نفس صفحة الأدمن بكلمة سر خاصة بيه، وبيشوف تبويب الطلبات بس ويغيّر حالتها. مش هيشوف المنيو ولا الإعدادات ولا العملاء ولا الإيرادات.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="password"
          dir="ltr"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          placeholder={enabled ? "كلمة سر جديدة للموظف" : "كلمة سر الموظف (6 على الأقل)"}
          className="min-w-0 flex-1 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs font-bold text-ink outline-none focus:border-orange-500"
        />
        <button onClick={() => save(pass)} disabled={busy || pass.trim().length < 6} className="btn btn-primary btn-sm disabled:opacity-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {enabled ? "تغيير" : "تفعيل"}
        </button>
        {enabled && (
          <button onClick={() => save("")} disabled={busy} className="btn btn-glass btn-sm !text-red-500">
            إيقاف
          </button>
        )}
      </div>
      {msg && <p className="mt-2 text-[11px] font-bold text-ink-2">{msg}</p>}
    </div>
  );
}
