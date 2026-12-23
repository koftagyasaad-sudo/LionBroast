"use client";

import { useCallback, useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Award,
  Sparkles,
  Phone,
  User,
  Check,
  Copy,
  UtensilsCrossed,
  Loader2,
  Coins,
  Flame,
  QrCode,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { fetchCustomerPassAction, saveCustomerAction } from "@/app/actions";
import MemberExists from "@/components/MemberExists";
import { useApp } from "@/store/app-store";
import { normalizeEgyptPhone } from "@/lib/utils";

interface CustomerQRCodeProps {
  open: boolean;
  onClose: () => void;
  whatsapp?: string;
}

type Card = { name: string; loyaltyPoints: number; discountPercent: number };

/** The code this device already has (older versions kept it under its own key). */
function savedCode(): string {
  const code = useApp.getState().customerCode;
  if (code) return code;
  try {
    return localStorage.getItem("lion_vip_code") || "";
  } catch {
    return "";
  }
}

export default function CustomerQRCode({ open, onClose, whatsapp }: CustomerQRCodeProps) {
  const [step, setStep] = useState<"loading" | "form" | "exists" | "card">("loading");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  // hidden from people; bots that fill every field get rejected by the server
  const [website, setWebsite] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [card, setCard] = useState<Card | null>(null);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const saveCode = useApp((s) => s.setCustomerCode);

  // the real, current balance (one lookup when the card is opened)
  const showCard = useCallback(async (code: string) => {
    setCustomerCode(code);
    setStep("card");
    const res = await fetchCustomerPassAction(code).catch(() => null);
    if (res?.ok && res.data) {
      setCard(res.data);
      setName(res.data.name);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const code = savedCode();
    if (!code) {
      const profile = useApp.getState().customer;
      setName((n) => n || profile?.name || "");
      setPhone((p) => p || profile?.primaryPhone || "");
      setStep("form");
      return;
    }
    if (useApp.getState().customerCode !== code) saveCode(code);
    setName(useApp.getState().customer?.name || localStorage.getItem("lion_vip_name") || "");
    void showCard(code);
  }, [open, saveCode, showCard]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setLoading(true);
    setFormError(null);
    try {
      const res = await saveCustomerAction({ name: name.trim(), phone: phone.trim(), website, passCode: customerCode || undefined });
      if ("exists" in res && res.exists) {
        setStep("exists");
        return;
      }
      if (!res.ok || !res.code) {
        setFormError(res.error || "تعذر إنشاء البطاقة. حاول مرة أخرى.");
        return;
      }
      saveCode(res.code);
      void showCard(res.code);
    } catch {
      setFormError("حدث خطأ في الاتصال. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (customerCode) {
      navigator.clipboard.writeText(customerCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
        {/* خلفية معتمة */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/85 backdrop-blur-md"
        />

        {/* حاوية النافذة المنبثقة */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", damping: 25, stiffness: 280 }}
          className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/40 bg-surface p-6 md:p-8 text-ink shadow-lg"
        >
          {/* زر إغلاق X */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 left-5 grid size-9 place-items-center rounded-full bg-brand-500/10 hover:bg-brand-500/10 text-ink-2 hover:text-ink transition cursor-pointer border border-line"
          >
            <X className="size-4" />
          </button>

          {/* لوجو المطعم بحجم محكوم */}
          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 p-2 flex items-center justify-center shadow-lg shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/icon-512.png"
              alt="بروست الأسد"
              className="w-8 h-8 object-contain rounded-xl block"
            />
          </div>

          {step === "loading" ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="size-8 text-brand-600 animate-spin" />
              <p className="text-xs text-ink-2 font-bold">جاري تحميل بيانات العضوية...</p>
            </div>
          ) : step === "form" ? (
            /* ================= 1. نموذج تسجيل العميل الجديد ================= */
            <div className="space-y-5 text-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-[11px] font-black text-brand-600 mb-2">
                  <Sparkles className="size-3 text-brand-600" />
                  <span>عضوية الأسد VIP الحصرية </span>
                </span>
                <h3 className="text-xl md:text-2xl font-black text-ink">
                  سجّل واستلم كارت الـ QR فوراً!
                </h3>
                <p className="text-xs text-ink-2 mt-1 max-w-xs mx-auto leading-relaxed">
                  احصل على 50 نقطة ترحيبية وخصم 10% على أول طلب ليك.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5 text-right">
                <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="pointer-events-none absolute size-0 overflow-hidden opacity-0" />
                <div>
                  <label className="block text-[11px] font-bold text-ink-2 mb-1 mr-1">
                    الاسم بالكامل:
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="مثال: محمد سعيد"
                      className="w-full rounded-2xl border border-line bg-surface pr-10 pl-4 py-3 text-xs font-bold text-ink placeholder:text-zinc-600 outline-none focus:border-orange-500 transition shadow-inner"
                    />
                    <User className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-orange-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-ink-2 mb-1 mr-1">
                    رقم الموبايل (واتساب للطلبات):
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010XXXXXXXX"
                      className="w-full rounded-2xl border border-line bg-surface pl-10 pr-4 py-3 text-xs font-bold text-ink placeholder:text-zinc-600 outline-none focus:border-orange-500 transition text-right shadow-inner"
                    />
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-orange-500" />
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  {formError && <p className="text-center text-[11px] font-bold text-red-400">{formError}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 py-3.5 text-xs font-black text-white shadow-lg transition cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Award className="size-4" />
                    )}
                    <span>{loading ? "جاري إصدار الكارت..." : "إصدار كارت الأسد VIP الآن "}</span>
                  </button>

                  <button type="button" onClick={() => setStep("exists")} className="w-full py-1 text-xs font-bold text-brand-600 underline-offset-4 hover:underline">
                    عندي بطاقة قبل كده
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 text-[11px] font-bold text-ink-2 hover:text-ink-2 transition"
                  >
                    تصفح الموقع بدون تسجيل
                  </button>
                </div>
              </form>
            </div>
          ) : step === "exists" ? (
            <MemberExists
              phone={phone ? normalizeEgyptPhone(phone) : undefined}
              whatsapp={whatsapp}
              onLinked={(code) => void showCard(code)}
              onSkip={onClose}
            />
          ) : (
            /* ================= 2. بطاقة العميل ورمز الـ QR ================= */
            <div className="space-y-5 text-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-black text-emerald-400 mb-1.5">
                  <Check className="size-3" /> بطاقة VIP نشطة
                </span>
                <h3 className="text-xl font-black text-ink">
                  أهلاً بك يا بطل، <span className="text-brand-600">{name}</span> 
                </h3>
                <p className="text-xs text-ink-2 mt-0.5">
                  نقاطك بتتجمع لوحدها على كل طلب من الموقع بنفس الرقم.
                </p>
              </div>

              {/* حاوية الـ QR كود الرسمية */}
              <div className="relative mx-auto my-2 size-44 rounded-2xl bg-white p-2.5 shadow-lg ring-4 ring-orange-500/30 flex items-center justify-center">
<QRCodeSVG value={`${window.location.origin}/pass/${customerCode}`} size={156} level="M" />
              </div>

              {/* شريط الكود مع زر النسخ */}
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 w-fit mx-auto">
                <span className="text-xs font-black tracking-widest text-brand-600 font-mono" dir="ltr">
                  {customerCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1 rounded-xl bg-brand-500/10 hover:bg-brand-500/15 px-2.5 py-1 text-[10px] font-bold text-ink transition cursor-pointer"
                >
                  {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                  <span>{copied ? "تم النسخ" : "نسخ"}</span>
                </button>
              </div>

              {/* مميزات العضوية */}
              <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-line bg-surface p-3 text-xs">
                <div className="rounded-xl bg-black/40 p-2 border border-line">
                  <div className="flex items-center justify-center gap-1 text-[10px] text-ink-2 mb-0.5">
                    <Coins className="size-3 text-brand-600" />
                    <span>رصيد نقاطك</span>
                  </div>
                  <span className="text-sm font-black text-brand-600">{card ? `${card.loyaltyPoints} نقطة` : "…"}</span>
                </div>

                <div className="rounded-xl bg-black/40 p-2 border border-line">
                  <div className="flex items-center justify-center gap-1 text-[10px] text-ink-2 mb-0.5">
                    <Flame className="size-3 text-red-500" />
                    <span>خصم أول طلب</span>
                  </div>
                  <span className="text-sm font-black text-emerald-400">{!card ? "…" : card.discountPercent > 0 ? `${card.discountPercent}% على أول طلب` : "اتستخدم"}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-orange-600 hover:bg-orange-500 py-3 text-xs font-black text-white shadow-lg transition cursor-pointer"
                >
                  <UtensilsCrossed className="size-3.5" />
                  <span>دخول للمنيو</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
