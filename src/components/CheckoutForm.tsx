"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, Banknote, Bike, CheckCircle2, Drumstick, MapPin, MessageCircle, ShoppingBag, Smartphone, Store, UtensilsCrossed, Wallet } from "lucide-react";
import { submitOrderAction } from "@/app/actions";
import { cartCount, cartSubtotal, useApp } from "@/store/app-store";
import { useMounted } from "@/lib/hooks";
import { isEgyptMobile, normalizeEgyptPhone, waLink } from "@/lib/utils";
import { OUT_OF_RANGE } from "@/lib/constants";
import { stripEmoji } from "@/lib/text";
import { imgAt } from "@/lib/img-width";
import { pinDessouk } from "@/lib/zones-list";
import ZonePicker from "@/components/ZonePicker";
import StoreNotice from "@/components/StoreNotice";
import UsePoints from "@/components/UsePoints";
import { pixelOn, track } from "@/lib/pixel";
import type { ZoneDTO } from "@/lib/types";

interface Done {
  orderNumber: string;
  total: number;
  passCode: string;
  waText: string;
}

const input =
  "w-full rounded-2xl border border-line bg-surface/80 px-4 py-3 text-sm font-semibold outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 placeholder:text-ink-2/60";
type OrderType = "delivery" | "takeaway" | "dinein";
type Pay = "cash" | "wallet" | "instapay";
const TYPES: { id: OrderType; label: string; hint: string; Icon: typeof Bike }[] = [
  { id: "delivery", label: "دليفري", hint: "لحد باب البيت", Icon: Bike },
  { id: "takeaway", label: "تيك أواي", hint: "تستلم من الفرع", Icon: Store },
  { id: "dinein", label: "حجز ترابيزة", hint: "تاكل في الصالة", Icon: UtensilsCrossed },
];
const PAYS: { id: Pay; label: string; Icon: typeof Bike }[] = [
  { id: "cash", label: "كاش", Icon: Banknote },
  { id: "wallet", label: "محفظة", Icon: Wallet },
  { id: "instapay", label: "انستا باي", Icon: Smartphone },
];
const TYPE_AR: Record<OrderType, string> = { delivery: "دليفري", takeaway: "تيك أواي (استلام من الفرع)", dinein: "حجز ترابيزة في الصالة" };
const PAY_AR: Record<Pay, string> = { cash: "كاش", wallet: "محفظة إلكترونية", instapay: "انستا باي" };
const err = "mt-1 text-[11px] font-bold text-red-500";

export default function CheckoutForm({ zones, whatsapp, hours, loyalty }: { zones: ZoneDTO[]; whatsapp: string; hours?: unknown; loyalty?: unknown }) {
  const [points, setPoints] = useState({ points: 0, value: 0 });
  const customerCode = useApp((s) => s.customerCode);
  const mounted = useMounted();
  const cart = useApp((s) => s.cart);
  const customer = useApp((s) => s.customer);
  const clearCart = useApp((s) => s.clearCart);
  const pushRecentOrder = useApp((s) => s.pushRecentOrder);
  const setCustomerCode = useApp((s) => s.setCustomerCode);
  const pushToast = useApp((s) => s.pushToast);

  const [form, setForm] = useState({ name: "", phone: "", zoneId: "", address: "", notes: "" });
  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [pay, setPay] = useState<Pay>("cash");
  const [otherArea, setOtherArea] = useState("");
  const [people, setPeople] = useState("2");
  const [when, setWhen] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  // hidden from people; bots that fill every field get rejected by the server
  const [website, setWebsite] = useState("");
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
  const isDelivery = orderType === "delivery";
  const fee = isDelivery && zone ? Number(zone.fee ?? zone.price ?? 0) : 0;
  const outOfRange = isDelivery && form.zoneId === OUT_OF_RANGE;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "اكتب اسمك";
    if (!isEgyptMobile(form.phone)) e.phone = "رقم موبايل مصري صحيح (مثال 01012345678)";
    if (isDelivery) {
      if (!form.zoneId) e.zoneId = "اختار منطقة التوصيل";
      if (form.zoneId === OUT_OF_RANGE && otherArea.trim().length < 2) e.otherArea = "اكتب اسم منطقتك";
      if (form.address.trim().length < 5) e.address = "اكتب العنوان بالتفصيل";
    }
    if (orderType === "dinein") {
      const n = Number(people);
      if (!Number.isInteger(n) || n < 1 || n > 30) e.people = "عدد الأفراد من 1 لـ 30";
      if (when.trim().length < 2) e.when = "اكتب الميعاد (مثال: الليلة 9 مساءً)";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy || items.length === 0 || !validate()) return;
    setBusy(true);
    setServerError("");
    const addressText =
      orderType === "delivery"
        ? (outOfRange ? `[منطقة: ${otherArea.trim()}] ` : "") + form.address.trim()
        : orderType === "takeaway"
          ? "استلام من الفرع (تيك أواي)"
          : `حجز ترابيزة في الصالة · ${Number(people)} أفراد · الميعاد: ${when.trim()}`;
    try {
      const orderPayload = {
        orderType,
        paymentMethod: pay,
        customerName: form.name.trim(),
        customerPhone: normalizeEgyptPhone(form.phone),
        address: addressText,
        deliveryZoneId: !isDelivery ? undefined : outOfRange ? OUT_OF_RANGE : zone?.id,
        notes: form.notes.trim(),
        items: items.map((i) => ({ menuItemId: i.id, size: i.sizeLabel ?? "", flavor: i.flavor ?? "", note: i.note ?? "", quantity: i.qty })),
      };
      // Same key for the same order content (survives a refresh), a new key if anything changed.
      const sig = JSON.stringify([orderPayload, points.value > 0]);
      let idempotencyKey = "";
      try {
        const saved = JSON.parse(sessionStorage.getItem("order-idem") || "null");
        if (saved && saved.sig === sig && typeof saved.key === "string") idempotencyKey = saved.key;
      } catch {}
      if (!idempotencyKey) {
        idempotencyKey = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");
        try {
          sessionStorage.setItem("order-idem", JSON.stringify({ sig, key: idempotencyKey }));
        } catch {}
      }
      // Network failure (not a server "no") → try again with the same key; the server returns the same order, never a second one.
      let res: Awaited<ReturnType<typeof submitOrderAction>> | null = null;
      for (let attempt = 0; attempt < 3 && !res; attempt++) {
        try {
          res = await submitOrderAction({ ...orderPayload, idempotencyKey, website, passCode: customerCode ?? undefined, usePoints: points.value > 0 });
        } catch {
          if (attempt < 2) await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        }
      }
      if (!res) {
        setServerError("النت ضعيف ومقدرناش نأكد الطلب. اضغط تأكيد تاني — مش هيتسجل مرتين.");
        return;
      }
      if (res.ok) {
        try {
          sessionStorage.removeItem("order-idem");
        } catch {}
      }
      if (!res.ok || !res.orderNumber) {
        setServerError(res.error || "حصلت مشكلة. جرّب تاني.");
        return;
      }
      const lines = items
        .map((i, n) => `${n + 1}. ${stripEmoji(i.nameAr)}${i.sizeLabel ? ` (${i.sizeLabel})` : ""}${i.flavor === "spicy" ? " - سبايسي" : i.flavor === "original" ? " - عادي" : ""} × ${i.qty}${i.note?.trim() ? `\n   ملحوظة: ${i.note.trim()}` : ""}`)
        .join("\n");
      const waText = [
        `*طلب جديد - بروست الأسد*`,
        `رقم الطلب: ${res.orderNumber}`,
        `الاسم: ${form.name.trim()}`,
        `الموبايل: ${normalizeEgyptPhone(form.phone)}`,
        `نوع الطلب: ${TYPE_AR[orderType]}`,
        `الدفع: ${PAY_AR[pay]}`,
        isDelivery ? `المنطقة: ${zone ? stripEmoji(zone.nameAr) : `${otherArea.trim()} (خارج القائمة - برجاء تحديد سعر التوصيل)`}` : "",
        `${isDelivery ? "العنوان" : "التفاصيل"}: ${addressText}`,
        lines,
        `المجموع: ${res.subtotal ?? subtotal} ج.م`,
        Number(res.discountAmount) > 0 ? `خصم أول طلب: -${res.discountAmount} ج.م` : "",
        Number(res.pointsDiscount) > 0 ? `خصم ${res.pointsUsed} نقطة: -${res.pointsDiscount} ج.م` : "",
        isDelivery && !outOfRange ? `التوصيل: ${res.deliveryFee ?? fee} ج.م` : "",
        `الإجمالي: ${res.totalAmount} ج.م`,
        form.notes.trim() ? `ملاحظات: ${form.notes.trim()}` : "",
        // the restaurant checks the real order (and its price) in the dashboard, not the editable text of this message
        `للمطعم - الطلب في السيستم: ${window.location.origin}/admin?order=${encodeURIComponent(res.orderNumber)}`,
      ]
        .filter(Boolean)
        .join("\n");

      pushRecentOrder({
        orderNumber: res.orderNumber,
        total: Number(res.totalAmount ?? 0),
        createdAt: new Date().toISOString(),
        zone: zone ? zone.nameAr : "",
        // the timed offer cannot be ordered again later
        lines: items.filter((i) => !i.id.startsWith("offer:")).map((i) => ({ id: i.id, size: i.sizeLabel, flavor: i.flavor, qty: i.qty, note: i.note, nameAr: i.nameAr })),
      });
      track("Purchase", { currency: "EGP", value: Number(res.totalAmount ?? 0), num_items: items.length, content_type: "product", content_ids: items.map((i) => i.id) }, res.orderNumber);
      if (res.passCode) setCustomerCode(res.passCode);
      clearCart();
      setDone({ orderNumber: res.orderNumber, total: Number(res.totalAmount ?? 0), passCode: res.passCode ?? "", waText });
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (pixelOn()) await new Promise((r) => setTimeout(r, 350)); // let the ad measurement leave before the page does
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
        <h1 className="heading mt-5 text-2xl md:text-3xl">طلبك اتسجل عندنا</h1>
        <p className="mt-2 text-sm font-semibold leading-relaxed text-ink-2">
          فاضل خطوة واحدة: ابعت رسالة الواتساب الجاهزة عشان نأكد طلبك ونبدأ نجهزه. لو بعتها خلاص، مستنيينك نكلمك.
        </p>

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
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute size-0 overflow-hidden opacity-0"
      />
      <div className="glass-strong space-y-5 rounded-[2rem] p-6 md:p-8">
        <div>
          <h1 className="heading text-2xl md:text-3xl">إتمام الطلب</h1>
          <p className="mt-1 text-xs text-ink-2">اختار نوع الطلب وطريقة الدفع وكمّل بياناتك.</p>
        </div>
        <StoreNotice hours={hours} />

        <div>
          <label className="mb-1.5 block text-xs font-bold text-ink-2">نوع الطلب</label>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map(({ id, label, hint, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setOrderType(id)}
                aria-pressed={orderType === id}
                className={`rounded-2xl border p-3 text-center transition ${orderType === id ? "border-brand-500 bg-brand-500/10 ring-4 ring-brand-500/10" : "border-line bg-surface/70"}`}
              >
                <Icon className={`mx-auto size-5 ${orderType === id ? "text-brand-600" : "text-ink-2"}`} strokeWidth={1.8} />
                <div className="mt-1.5 text-sm font-extrabold">{label}</div>
                <div className="text-[10px] text-ink-2">{hint}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-ink-2">طريقة الدفع</label>
          <div className="grid grid-cols-3 gap-2">
            {PAYS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPay(id)}
                aria-pressed={pay === id}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-sm font-extrabold transition ${pay === id ? "border-brand-500 bg-brand-500/10 text-brand-700 ring-4 ring-brand-500/10" : "border-line bg-surface/70"}`}
              >
                <Icon className="size-4" strokeWidth={1.9} />
                {label}
              </button>
            ))}
          </div>
          {pay !== "cash" && (
            <p className="mt-2 text-[11px] font-semibold text-ink-2">
              هنبعتلك بيانات التحويل على واتساب بعد التأكيد، وابعت لينا صورة التحويل.
            </p>
          )}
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

        {isDelivery && (
          <>
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-2">
            <Bike className="size-3.5 text-brand-600" strokeWidth={1.9} />
            منطقة التوصيل
          </label>
          <ZonePicker
            className={input}
            invalid={Boolean(errors.zoneId)}
            value={form.zoneId}
            onChange={(id) => {
              setForm((f) => ({ ...f, zoneId: id }));
              setErrors((e) => ({ ...e, zoneId: "" }));
            }}
            options={pinDessouk(zones).map((z) => ({
              id: z.id,
              name: stripEmoji(z.nameAr),
              fee: Number(z.fee ?? z.price ?? 0),
              eta: typeof z.estimatedMinutes === "number" ? `${z.estimatedMinutes} دقيقة` : z.estimatedMinutes ? String(z.estimatedMinutes) : undefined,
            }))}
            extra={{ id: OUT_OF_RANGE, label: "منطقتي مش في القائمة (هنرد عليك بالسعر)" }}
          />
          {errors.zoneId && <p className={err}>{errors.zoneId}</p>}
          {outOfRange && (
            <div className="mt-2">
              <input className={input} value={otherArea} onChange={(e) => setOtherArea(e.target.value)} placeholder="اكتب اسم منطقتك" maxLength={60} />
              <p className="mt-1 text-[11px] font-semibold text-ink-2">هيوصلنا طلبك على واتساب ونرد عليك بسعر التوصيل.</p>
              {errors.otherArea && <p className={err}>{errors.otherArea}</p>}
            </div>
          )}
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-2">
            <MapPin className="size-3.5 text-brand-600" strokeWidth={1.9} />
            العنوان بالتفصيل
          </label>
          <textarea className={`${input} min-h-24 resize-none`} value={form.address} onChange={set("address")} placeholder="الشارع، رقم العمارة، الدور، أقرب علامة" />
          {errors.address && <p className={err}>{errors.address}</p>}
        </div>

          </>
        )}

        {orderType === "takeaway" && (
          <p className="rounded-2xl bg-brand-500/10 p-3 text-xs font-bold text-brand-700">هتستلم طلبك من الفرع، ومفيش رسوم توصيل.</p>
        )}

        {orderType === "dinein" && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-ink-2">عدد الأفراد</label>
              <input className={input} value={people} onChange={(e) => setPeople(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" dir="ltr" />
              {errors.people && <p className={err}>{errors.people}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-ink-2">الميعاد</label>
              <input className={input} value={when} onChange={(e) => setWhen(e.target.value)} placeholder="الليلة 9 مساءً" maxLength={40} />
              {errors.when && <p className={err}>{errors.when}</p>}
            </div>
          </div>
        )}

      </div>

      <aside className="glass-strong h-fit space-y-4 rounded-[2rem] p-6 lg:sticky lg:top-28">
        <h2 className="text-base font-extrabold">ملخص الطلب · {cartCount(items)} قطعة</h2>
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {items.map((i) => (
            <div key={i.key} className="flex items-center gap-3 text-sm">
              <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-100/70 dark:bg-brand-700/20">
                {i.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imgAt(i.image, 640)} alt="" className="size-full object-cover" />
                ) : (
                  <Drumstick className="size-5 text-brand-500/70" strokeWidth={1.5} />
                )}
              </div>
              <span className="min-w-0 flex-1 truncate font-semibold">
                {stripEmoji(i.nameAr)}
                {i.flavor === "spicy" && <span className="ms-1 text-[10px] font-bold text-red-600">سبايسي</span>}
                {i.flavor === "original" && <span className="ms-1 text-[10px] font-bold text-ink-2">عادي</span>} <span className="text-ink-2">× {i.qty}</span>
                {i.note?.trim() && <span className="mt-0.5 block truncate text-[10px] font-semibold text-brand-700">ملحوظة: {i.note.trim()}</span>}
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
            <span className="font-bold text-ink">{!isDelivery ? "بدون" : outOfRange ? "يُحدد بعد المراجعة" : zone ? `${fee} ج.م` : "—"}</span>
          </div>
          <div className="pt-1">
            <label className="mb-1 block text-[11px] font-bold text-ink-2">ملاحظات على الطلب (اختياري)</label>
            <textarea className={`${input} min-h-16 resize-none !py-2.5 text-xs`} value={form.notes} onChange={set("notes")} placeholder="مثال: الدليفري يرن عند الباب" maxLength={500} />
          </div>
          {customerCode && (
            <div className="pt-1">
              <UsePoints code={customerCode} rule={loyalty} payable={subtotal} value={points.value} onChange={(p, v) => setPoints({ points: p, value: v })} />
            </div>
          )}
          {points.value > 0 && (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>خصم {points.points} نقطة</span>
              <span className="font-bold">-{points.value} ج.م</span>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold">
            <span>الإجمالي</span>
            <span className="text-brand-600">{Math.round((subtotal - points.value + (outOfRange ? 0 : fee)) * 100) / 100} ج.م{outOfRange ? " + توصيل" : ""}</span>
          </div>
          <p className="pt-1 text-[11px] text-ink-2">خصم الترحيب لأعضاء VIP بيتطبق تلقائياً على أول طلب.</p>
        </div>

        {serverError && <p className="rounded-2xl bg-red-500/10 p-3 text-xs font-bold text-red-600">{serverError}</p>}

        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy || items.length === 0} className="btn btn-primary btn-lg min-w-0 flex-1">
            {busy ? "جاري الإرسال..." : "تأكيد الطلب"}
          </button>
          <Link href="/menu" className="btn btn-glass btn-md shrink-0 !px-3.5 text-xs">
            نسيت تضيف حاجة؟
          </Link>
        </div>
      </aside>
    </form>
  );
}
