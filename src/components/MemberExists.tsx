"use client";

import { useState } from "react";
import { KeyRound, Loader2, MessageCircle } from "lucide-react";
import { fetchCustomerPassAction } from "@/app/actions";
import { useApp } from "@/store/app-store";
import { waLink } from "@/lib/utils";
import { WHATSAPP_NUMBER } from "@/lib/constants";

/**
 * This phone already has a loyalty card. A phone number alone never opens it: the visitor types the card code,
 * or asks for it on WhatsApp from that same number (which is what proves the card is theirs).
 */
export default function MemberExists({
  phone,
  whatsapp,
  onLinked,
  onSkip,
}: {
  phone?: string;
  whatsapp?: string;
  onLinked: (code: string) => void;
  onSkip: () => void;
}) {
  const setCustomerCode = useApp((s) => s.setCustomerCode);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const link = async () => {
    const given = code.trim().toUpperCase();
    if (!given || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetchCustomerPassAction(given);
      if (!res.ok || !res.data) return setError(res.error || "الكود مش صحيح. راجعه وجرّب تاني.");
      setCustomerCode(res.data.code);
      onLinked(res.data.code);
    } catch {
      setError("تعذر الاتصال. جرّب تاني.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 py-2 text-center" dir="rtl">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-500/15 text-brand-600">
        <KeyRound className="size-7" strokeWidth={1.8} />
      </span>
      <div>
        <h2 className="text-xl font-extrabold">{phone ? "أهلاً بيك تاني" : "عندك بطاقة VIP؟"}</h2>
        <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-ink-2">
          {phone ? "الرقم ده عنده بطاقة VIP. اكتب كودها عشان تفتحها على الجهاز ده." : "اكتب كود بطاقتك عشان تفتحها على الجهاز ده."}
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void link();
        }}
        className="space-y-2"
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          dir="ltr"
          maxLength={20}
          autoCapitalize="characters"
          aria-label="كود البطاقة"
          placeholder="LION-XXXXXXXX"
          className="w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-center font-mono text-base font-bold tracking-wider outline-none focus:border-brand-500"
        />
        {error && <p className="text-xs font-bold text-red-600">{error}</p>}
        <button type="submit" disabled={busy || !code.trim()} className="btn btn-primary btn-lg w-full disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />}
          افتح بطاقتي
        </button>
      </form>
      <a
        href={waLink(whatsapp || WHATSAPP_NUMBER, `أهلاً، نسيت كود بطاقة VIP بتاعتي${phone ? ` (رقمي ${phone})` : ""}. ممكن تبعتوهولي؟`)}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-glass btn-md w-full"
      >
        <MessageCircle className="size-4 text-[#1c9f4e]" strokeWidth={2} />
        نسيت الكود؟ اطلبه على واتساب من نفس الرقم
      </a>
      <button type="button" onClick={onSkip} className="mx-auto block text-xs font-bold text-ink-2 underline-offset-4 hover:underline">
        كمّل من غير البطاقة
      </button>
    </div>
  );
}
