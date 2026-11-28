"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, Bike, CheckCircle2, Drumstick, MapPin, MessageCircle, ShoppingBag } from "lucide-react";
import { submitOrderAction } from "@/app/actions";
import { cartCount, cartSubtotal, useApp } from "@/store/app-store";
import { useMounted } from "@/lib/hooks";
import { isEgyptMobile, normalizeEgyptPhone, waLink } from "@/lib/utils";
import { OUT_OF_RANGE } from "@/lib/constants";
import { stripEmoji } from "@/lib/text";
import type { ZoneDTO } from "@/lib/types";

interface Done {
  orderNumber: string;
  total: number;
  passCode: string;
  waText: string;
}

const input =
  "w-full rounded-2xl border border-line bg-surface/80 px-4 py-3 text-sm font-semibold outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 placeholder:text-ink-2/60";
const err = "mt-1 text-[11px] font-bold text-red-500";

export default function CheckoutForm({ zones, whatsapp }: { zones: ZoneDTO[]; whatsapp: string }) {
  const mounted = useMounted();
  const cart = useApp((s) => s.cart);
  const customer = useApp((s) => s.customer);
  const clearCart = useApp((s) => s.clearCart);
  const pushRecentOrder = useApp((s) => s.pushRecentOrder);
  const setCustomerCode = useApp((s) => s.setCustomerCode);
  const pushToast = useApp((s) => s.pushToast);

  const [form, setForm] = useState({ name: "", phone: "", zoneId: "", address: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  // Prefill from the saved customer profile once.
  useEffect(() => {
    if (!mounted || !customer) return;
    setForm((f) => ({
      name: f.name || customer.name,
      phone: f.phone || customer.primaryPhone,
      zoneId: f.zoneId || customer.zoneId || "",
      address:
        f.address ||
        [customer.street, customer.building && `عمارة ${customer.building}`, customer.flat && `شقة ${customer.flat}`, customer.landmark && `بجوار ${customer.landmark}`]
          .filter(Boolean)
          .join("، "),
      notes: f.notes,
    }));
  }, [mounted, customer]);

  const items = mounted ? cart : [];
  const subtotal = cartSubtotal(items);
  const zone = useMemo(() => zones.find((z) => z.id === form.zoneId), [zones, form.zoneId]);
  const fee = zone ? Number(zone.fee ?? zone.price ?? 0) : 0;
  const outOfRange = form.zoneId === OUT_OF_RANGE;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "اكتب اسمك";
    if (!isEgyptMobile(form.phone)) e.phone = "رقم موبايل مصري صحيح (مثال 01012345678)";
    if (!form.zoneId) e.zoneId = "اختار منطقة التوصيل";
    if (form.address.trim().length < 5) e.address = "اكتب العنوان بالتفصيل";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy || items.length === 0 || !validate()) return;
    setBusy(true);
    setServerError("");
    try {
      const res = await submitOrderAction({
        customerName: form.name.trim(),
        customerPhone: normalizeEgyptPhone(form.phone),
        address: form.address.trim(),
        deliveryZoneId: zone ? zone.id : undefined,
        notes: form.notes.trim(),
        items: items.map((i) => ({ menuItemId: i.id, size: i.sizeLabel ?? "", quantity: i.qty })),
      });
      if (!res.ok || !res.orderNumber) {
        setServerError(res.error || "حصلت مشكلة. جرّب تاني.");
        return;
      }
      const lines = items.map((i, n) => `${n + 1}. ${stripEmoji(i.nameAr)} × ${i.qty}`).join("\n");
      const waText = [
        `*طلب جديد - بروست الأسد*`,
        `رقم الطلب: ${res.orderNumber}`,
        `الاسم: ${form.name.trim()}`,
        `الموبايل: ${normalizeEgyptPhone(form.phone)}`,
        `المنطقة: ${zone ? stripEmoji(zone.nameAr) : "خارج المناطق (يُحدد بعد المراجعة)"}`,
        `العنوان: ${form.address.trim()}`,
        lines,
        `الإجمالي: ${res.totalAmount} ج.م`,
        form.notes.trim() ? `ملاحظات: ${form.notes.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      pushRecentOrder({
        orderNumber: res.orderNumber,
        total: Number(res.totalAmount ?? 0),
        createdAt: new Date().toISOString(),
        zone: zone ? zone.nameAr : "",
      });
      if (res.passCode) setCustomerCode(res.passCode);
      clearCart();
      setDone({ orderNumber: res.orderNumber, total: Number(res.totalAmount ?? 0), passCode: res.passCode ?? "", waText });
      window.scrollTo({ top: 0, behavior: "smooth" });
      // Open WhatsApp with the order right away (the success screen keeps a button in case it's blocked).
      window.location.href = waLink(whatsapp || "201034419424", waText);
    } catch {
      setServerError("تعذر الاتصال بالسيرفر. تأكد من الإنترنت وجرّب تاني.");
      pushToast({ title: "تعذر إرسال الطلب", tone: "warn" });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="glass-strong mx-auto max-w-xl rounded-[2rem] p-8 text-center md:p-12" dir="rtl">
        <span className="icon-tile mx-auto !size-16 !rounded-full">
          <CheckCircle2 className="size-8" strokeWidth={1.5} />
        </span>
        <h1 className="heading mt-5 text-2xl md:text-3xl">تم استلام طلبك</h1>
        <p className="mt-2 text-sm text-ink-2">هنتواصل معاك للتأكيد، وطلبك هيتجهز سخن.</p>

        <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-3xl border border-line bg-surface/70 p-4">
            <div className="text-xs text-ink-2">رقم الطلب</div>
            <div className="mt-1 font-mono text-base font-extrabold" dir="ltr">
              {done.orderNumber}
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-surface/70 p-4">
            <div className="text-xs text-ink-2">الإجمالي</div>
            <div className="mt-1 text-base font-extrabold text-brand-600">{done.total} ج.م</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a href={waLink(whatsapp || "201034419424", done.waText)} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg">
              <MessageCircle className="size-4" strokeWidth={1.9} />
              أرسل الطلب على واتساب
            </a>
          <Link href="/menu" className="btn btn-glass btn-lg">
            طلب جديد
          </Link>
        </div>
        {done.passCode && (
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-ink-2">
            <BadgeCheck className="size-4 text-brand-600" strokeWidth={1.9} />
            كود بطاقة VIP الخاصة بك: <b className="font-mono text-ink" dir="ltr">{done.passCode}</b>
          </p>
        )}
      </div>
    );
  }

  if (mounted && items.length === 0) {
    return (
      <div className="glass-strong mx-auto max-w-xl rounded-[2rem] p-10 text-center" dir="rtl">
        <span className="icon-tile mx-auto !size-14">
          <ShoppingBag className="size-6" strokeWidth={1.5} />
        </span>
        <h1 className="heading mt-4 text-2xl">السلة فاضية</h1>
        <p className="mt-2 text-sm text-ink-2">أضف وجبات من المنيو الأول.</p>
        <Link href="/menu" className="btn btn-primary btn-lg mt-6">
          تصفح المنيو
          <ArrowLeft className="size-4" strokeWidth={2} />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.2fr_1fr]" dir="rtl" noValidate>
      <div className="glass-strong space-y-5 rounded-[2rem] p-6 md:p-8">
        <div>
          <h1 className="heading text-2xl md:text-3xl">إتمام الطلب</h1>
          <p className="mt-1 text-xs text-ink-2">املا بياناتك والدفع كاش عند الاستلام.</p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-ink-2">الاسم</label>
          <input className={input} value={form.name} onChange={set("name")} placeholder="الاسم بالكامل" autoComplete="name" />
          {errors.name && <p className={err}>{errors.name}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-ink-2">رقم الموبايل</label>
          <input
            className={input}
            value={form.phone}
            onChange={set("phone")}
            placeholder="01012345678"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
          />
          {errors.phone && <p className={err}>{errors.phone}</p>}
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-2">
            <Bike className="size-3.5 text-brand-600" strokeWidth={1.9} />
            منطقة التوصيل
          </label>
          <select className={input} value={form.zoneId} onChange={set("zoneId")}>
            <option value="">اختر المنطقة</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {stripEmoji(z.nameAr)} — {Number(z.fee ?? z.price ?? 0)} ج.م
              </option>
            ))}
            <option value={OUT_OF_RANGE}>منطقة أخرى (يُحدد التوصيل بعد المراجعة)</option>
          </select>
          {errors.zoneId && <p className={err}>{errors.zoneId}</p>}
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-2">
            <MapPin className="size-3.5 text-brand-600" strokeWidth={1.9} />
            العنوان بالتفصيل
          </label>
          <textarea className={`${input} min-h-24 resize-none`} value={form.address} onChange={set("address")} placeholder="الشارع، رقم العمارة، الدور، أقرب علامة" />
          {errors.address && <p className={err}>{errors.address}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-ink-2">ملاحظات (اختياري)</label>
          <input className={input} value={form.notes} onChange={set("notes")} placeholder="مثال: من غير بصل" maxLength={500} />
        </div>
      </div>

      <aside className="glass-strong h-fit space-y-4 rounded-[2rem] p-6 lg:sticky lg:top-28">
        <h2 className="text-base font-extrabold">ملخص الطلب · {cartCount(items)} قطعة</h2>
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {items.map((i) => (
            <div key={i.key} className="flex items-center gap-3 text-sm">
              <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-100/70 dark:bg-brand-700/20">
                {i.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.image} alt="" className="size-full object-cover" />
                ) : (
                  <Drumstick className="size-5 text-brand-500/70" strokeWidth={1.5} />
                )}
              </div>
              <span className="min-w-0 flex-1 truncate font-semibold">
                {stripEmoji(i.nameAr)} <span className="text-ink-2">× {i.qty}</span>
              </span>
              <span className="font-extrabold">{Math.round(i.unitPrice * i.qty * 100) / 100}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between text-ink-2">
            <span>قيمة الوجبات</span>
            <span className="font-bold text-ink">{subtotal} ج.م</span>
          </div>
          <div className="flex justify-between text-ink-2">
            <span>التوصيل</span>
            <span className="font-bold text-ink">{outOfRange ? "يُحدد بعد المراجعة" : zone ? `${fee} ج.م` : "—"}</span>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold">
            <span>الإجمالي</span>
            <span className="text-brand-600">{subtotal + (outOfRange ? 0 : fee)} ج.م{outOfRange ? " + توصيل" : ""}</span>
          </div>
          <p className="pt-1 text-[11px] text-ink-2">لو عندك خصم VIP بيتطبق تلقائياً عند التأكيد.</p>
        </div>

        {serverError && <p className="rounded-2xl bg-red-500/10 p-3 text-xs font-bold text-red-600">{serverError}</p>}

        <button type="submit" disabled={busy || items.length === 0} className="btn btn-primary btn-lg w-full">
          {busy ? "جاري الإرسال..." : "تأكيد الطلب"}
        </button>
      </aside>
    </form>
  );
}
