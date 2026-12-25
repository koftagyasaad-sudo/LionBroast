"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Bike, Check, ChefHat, Inbox, Loader2, MapPin, MessageCircle, Phone, Printer, RefreshCw, X } from "lucide-react";
import { adminLiveOrdersAction, adminSetDeliveryFeeAction, adminSetOrderStatusAction } from "@/app/admin-actions";
import type { AdminOrder } from "@/lib/admin-types";
import type { OrderAlerts } from "@/components/admin/useOrderAlerts";
import { CONFIRM_MINUTES } from "@/lib/order-status";
import { printReceipt } from "@/lib/receipt";
import { latinDigits, waLink } from "@/lib/utils";

const TYPE_AR: Record<string, string> = { delivery: "دليفري", takeaway: "تيك أواي", dinein: "حجز ترابيزة" };
const PAY_AR: Record<string, string> = { cash: "كاش", wallet: "محفظة", instapay: "انستا باي" };

const COLUMNS = [
  { key: "new", title: "مستني رسالة الواتساب", Icon: Inbox, has: ["AWAITING", "PENDING"], bar: "bg-amber-500" },
  { key: "kitchen", title: "في المطبخ", Icon: ChefHat, has: ["CONFIRMED", "PREPARING"], bar: "bg-orange-600" },
  { key: "road", title: "في السكة", Icon: Bike, has: ["ON_THE_WAY"], bar: "bg-emerald-500" },
];

/** The one button that moves an order forward. Takeaway and table orders are never "on the way". */
function nextStep(o: AdminOrder): { status: string; label: string } {
  if (o.status === "AWAITING") return { status: "PREPARING", label: "الرسالة وصلت، ابدأ التجهيز" };
  if (o.status === "PENDING") return { status: "PREPARING", label: "أكّد وابدأ التجهيز" };
  if (o.status === "ON_THE_WAY") return { status: "DELIVERED", label: "اتسلّم" };
  return o.orderType === "delivery" ? { status: "ON_THE_WAY", label: "خرج للتوصيل" } : { status: "DELIVERED", label: "اتسلّم" };
}

const remindText = (o: AdminOrder) =>
  [`أهلاً ${o.customerName}، معاك بروست الأسد 🦁`, `طلبك ${o.orderNumber} مستني تأكيدك:`, ...o.items.map((i) => `- ${i.nameAr} × ${i.quantity ?? i.qty}`), `الإجمالي: ${o.total} ج.م`, "", "ابعتلنا كلمة «تأكيد» هنا عشان نبدأ نجهزه."].join("\n");

const minutes = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
const daysText = (d: number) => (d === 1 ? "من يوم" : d === 2 ? "من يومين" : d <= 10 ? `من ${d} أيام` : `من ${d} يوم`);
const ageText = (m: number) => (m < 1 ? "دلوقتي" : m < 60 ? `من ${m} دقيقة` : m >= 1440 ? daysText(Math.floor(m / 1440)) : `من ${Math.floor(m / 60)} س و${m % 60} د`);

/** Why closed-page notifications are not on here, and what to do about it. */
export function PushHelp({ alerts }: { alerts: OrderAlerts }) {
  const text =
    alerts.problem ||
    (alerts.push === "install"
      ? "على الآيفون: من سفاري دوس «مشاركة» ← «إضافة إلى الشاشة الرئيسية»، وافتح «طلبات الأسد» من الأيقونة وفعّل الإشعارات من هناك."
      : alerts.push === "denied"
        ? "الإشعارات مقفولة من المتصفح. دوس على علامة القفل جنب عنوان الموقع ← الإشعارات ← سماح، وبعدين حدّث الصفحة."
        : alerts.on && alerts.push === "unsupported"
          ? "المتصفح ده مش بيدعم الإشعارات. الشاشة هترن طول ما الصفحة مفتوحة بس. استخدم كروم."
          : "");
  return text ? <p className="rounded-2xl bg-amber-500/15 px-4 py-3 text-xs font-bold leading-relaxed text-amber-900 dark:text-amber-200">{text}</p> : null;
}

/** Orders in progress as three columns, for the kitchen and the call centre. */
export default function LiveTab({
  alerts,
  onChange,
  onLoaded,
}: {
  alerts: OrderAlerts;
  onChange: (id: string, patch: Partial<AdminOrder>) => void;
  onLoaded: (orders: AdminOrder[]) => void;
}) {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(false);
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await adminLiveOrdersAction().catch(() => null);
    setLoading(false);
    if (!res?.success) return setError(res && "error" in res ? res.error : "تعذر الاتصال بالسيرفر.");
    setError("");
    const list = res.orders as unknown as AdminOrder[];
    setOrders(list);
    onLoaded(list);
  }, [onLoaded]);

  // when the screen opens, and again whenever the alert check says something changed
  useEffect(() => {
    void load();
  }, [load, alerts.version]);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const move = async (o: AdminOrder, status: string) => {
    setBusyId(o.id);
    const res = await adminSetOrderStatusAction(o.id, status).catch(() => null);
    setBusyId("");
    if (!res?.success) return setError(res && "error" in res ? res.error : "الحالة متغيرتش. راجع النت وجرّب تاني.");
    setError("");
    setOrders((list) => (list ?? []).map((x) => (x.id === o.id ? { ...x, status } : x)).filter((x) => x.status !== "DELIVERED" && x.status !== "CANCELLED"));
    onChange(o.id, { status });
    alerts.recheck();
  };

  const setFee = async (o: AdminOrder) => {
    const given = window.prompt(`سعر التوصيل المتفق عليه لطلب ${o.orderNumber} (ج.م)`);
    if (given === null) return;
    const res = await adminSetDeliveryFeeAction(o.id, Number(latinDigits(given))).catch(() => null);
    if (!res?.success) return setError(res && "error" in res ? res.error : "تعذر الاتصال بالسيرفر.");
    const patch = { deliveryFee: res.deliveryFee, total: res.total, needsFee: false };
    setOrders((list) => (list ?? []).map((x) => (x.id === o.id ? { ...x, ...patch } : x)));
    onChange(o.id, patch);
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">شاشة الطلبات</h1>
        <div className="flex gap-2">
          <button
            onClick={() => void alerts.toggle()}
            disabled={alerts.busy}
            aria-pressed={alerts.on}
            className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold transition ${alerts.on && alerts.push !== "off" ? "bg-emerald-600 text-white" : "bg-orange-600 text-white"}`}
          >
            <BellRing className="size-4" /> {alerts.busy ? "لحظة..." : !alerts.on ? "فعّل الإشعارات على الجهاز ده" : alerts.push === "on" ? "الإشعارات شغالة · اقفلها" : alerts.push === "off" ? "جرّب تفعيل الإشعارات تاني" : "الرنة شغالة · اقفلها"}
          </button>
          <button onClick={load} className="icon-btn" aria-label="تحديث">
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>
      {!alerts.on && <p className="text-xs font-semibold text-ink-2">فعّلها على كل جهاز بيستقبل الطلبات: إشعار لكل طلب حتى والصفحة مقفولة، والشاشة تتحدث لوحدها وترن.</p>}
      <PushHelp alerts={alerts} />
      {alerts.on && alerts.offline && <p className="rounded-2xl bg-red-600 px-4 py-3 text-sm font-extrabold text-white">النت قاطع أو الجلسة انتهت: طلبات جديدة ممكن تيجي من غير ما تظهر. راجع النت أو سجّل دخول تاني.</p>}
      {error && <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-xs font-bold text-red-600">{error}</p>}
      {!orders && !error && <Loader2 className="mx-auto my-16 size-7 animate-spin text-orange-500" />}

      {orders && (
        <div className="grid gap-4 xl:grid-cols-3">
          {COLUMNS.map((c) => {
            const list = orders.filter((o) => c.has.includes(o.status) && !(o.status === "AWAITING" && minutes(o.createdAt) >= CONFIRM_MINUTES));
            return (
              <section key={c.key} className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-extrabold">
                  <span className={`h-5 w-1.5 rounded-full ${c.bar}`} />
                  <c.Icon className="size-4" /> {c.title} <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs">{list.length}</span>
                </h2>
                {list.length === 0 && <p className="rounded-3xl border border-dashed border-line py-8 text-center text-xs font-semibold text-ink-2">مفيش طلبات هنا</p>}
                {list.map((o) => {
                  const step = nextStep(o);
                  const age = minutes(o.createdAt);
                  const late = ((o.status === "PENDING" || o.status === "AWAITING") && age >= 5) || age >= 60;
                  return (
                    <article key={o.id} className={`space-y-3 rounded-3xl border bg-surface p-4 shadow-sm ${o.status === "PENDING" ? "border-red-500/50" : o.status === "AWAITING" ? "border-amber-500/60" : "border-line"}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-base font-extrabold">{o.customerName}</p>
                          <p className="font-mono text-xs font-bold text-ink-2" dir="ltr">{o.orderNumber}</p>
                        </div>
                        <div className="shrink-0 text-end">
                          <p className="text-base font-black text-brand-600">{o.total} ج.م{o.needsFee ? " +" : ""}</p>
                          <p className={`text-[11px] font-extrabold ${late ? "text-red-600" : "text-ink-2"}`}>{ageText(age)}</p>
                        </div>
                      </div>
                      {o.status === "AWAITING" && (
                        <div className="space-y-2 rounded-2xl bg-amber-500/15 p-3 text-xs font-bold leading-relaxed text-amber-900 dark:text-amber-200">
                          <p>متبدأش التجهيز قبل ما رسالته توصل على الواتساب. هيتقفل لوحده بعد {CONFIRM_MINUTES - age} دقيقة.</p>
                          <a href={waLink(o.primaryPhone, remindText(o))} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl bg-[#128c4a] py-2 font-extrabold text-white">
                            <MessageCircle className="size-3.5" /> فكّره على الواتساب
                          </a>
                        </div>
                      )}
                      <ul className="space-y-1 border-y border-line py-2.5 text-sm font-bold">
                        {o.items.map((i, n) => (
                          <li key={n} className="flex gap-2">
                            <span className="min-w-7 text-brand-600">{i.quantity ?? i.qty}×</span> {i.nameAr}
                          </li>
                        ))}
                      </ul>
                      {o.notes && <p className="whitespace-pre-line rounded-2xl bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-200">{o.notes}</p>}
                      <div className="space-y-1 text-xs font-semibold text-ink-2">
                        <p>
                          <b className="text-ink">{TYPE_AR[o.orderType ?? "delivery"]}</b> · {PAY_AR[o.paymentMethod ?? "cash"]}
                          {o.deliveryZone ? ` · ${o.deliveryZone}` : ""}
                        </p>
                        <p className="flex gap-1.5"><MapPin className="mt-0.5 size-3.5 shrink-0" /> {o.address}</p>
                        <p className="flex items-center gap-3">
                          <a href={`tel:${o.primaryPhone}`} className="flex items-center gap-1.5 font-extrabold text-ink" dir="ltr"><Phone className="size-3.5" /> {o.primaryPhone}</a>
                          <a href={waLink(o.primaryPhone, `أهلاً ${o.customerName}، معاك بروست الأسد بخصوص طلبك ${o.orderNumber}`)} target="_blank" rel="noreferrer" className="font-extrabold text-[#1c9f4e]">واتساب</a>
                        </p>
                      </div>
                      {o.needsFee && (
                        <button onClick={() => setFee(o)} className="w-full rounded-2xl bg-red-500/10 py-2 text-xs font-extrabold text-red-600">خارج القائمة: حدد سعر التوصيل</button>
                      )}
                      <div className="flex gap-2">
                        <button onClick={() => move(o, step.status)} disabled={busyId === o.id} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-orange-600 py-3 text-sm font-extrabold text-white transition hover:bg-orange-500 disabled:opacity-60">
                          {busyId === o.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" strokeWidth={2.6} />} {step.label}
                        </button>
                        <button onClick={() => printReceipt(o)} className="grid w-12 place-items-center rounded-2xl border border-line" aria-label="طباعة البون" title="طباعة البون"><Printer className="size-4" /></button>
                        <button
                          onClick={() => window.confirm(`تلغي طلب ${o.customerName} (${o.orderNumber})؟`) && move(o, "CANCELLED")}
                          className="grid w-12 place-items-center rounded-2xl border border-line text-red-600"
                          aria-label="إلغاء الطلب"
                          title="إلغاء الطلب"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
