"use client";

import { useState } from "react";
import { Coins, Loader2 } from "lucide-react";
import { fetchCustomerPassAction } from "@/app/actions";
import { parseLoyalty, redeemable } from "@/lib/loyalty";

/**
 * Spending loyalty points at checkout. The balance is only looked up when the member taps (no request otherwise);
 * the server works the discount out again when the order is placed.
 */
export default function UsePoints({ code, rule: raw, payable, value, onChange }: { code: string; rule?: unknown; payable: number; value: number; onChange: (points: number, value: number) => void }) {
  const rule = parseLoyalty(raw);
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!rule.enabled) return null;

  const check = async () => {
    setBusy(true);
    setError("");
    const res = await fetchCustomerPassAction(code).catch(() => null);
    setBusy(false);
    if (!res?.ok || !res.data) return setError("تعذر معرفة رصيدك. جرّب تاني.");
    setBalance(res.data.loyaltyPoints);
    const can = redeemable(res.data.loyaltyPoints, payable, rule);
    onChange(can.points, can.value);
  };

  if (balance === null) {
    return (
      <div>
        <button type="button" onClick={check} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-500/50 bg-brand-500/5 py-2.5 text-xs font-extrabold text-brand-700">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Coins className="size-4" strokeWidth={2} />}
          استخدم نقاط كارت الـ VIP
        </button>
        {error && <p className="mt-1 text-[11px] font-bold text-red-600">{error}</p>}
      </div>
    );
  }
  const can = redeemable(balance, payable, rule);
  if (can.points === 0) {
    return (
      <p className="rounded-2xl bg-brand-500/5 px-3.5 py-2.5 text-xs font-bold leading-relaxed text-ink-2">
        رصيدك {balance} نقطة. أول ما توصل {rule.points} نقطة تاخد خصم {rule.value} ج.م.
      </p>
    );
  }
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-brand-500/40 bg-brand-500/10 px-3.5 py-2.5 text-xs font-bold">
      <input type="checkbox" checked={value > 0} onChange={(e) => (e.target.checked ? onChange(can.points, can.value) : onChange(0, 0))} className="size-4 accent-orange-500" />
      <span>
        استخدم {can.points} نقطة = خصم {can.value} ج.م <span className="text-ink-2">(رصيدك {balance})</span>
      </span>
    </label>
  );
}
