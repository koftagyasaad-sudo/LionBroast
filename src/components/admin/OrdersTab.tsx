"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, ChevronDown, UserRound, FileSpreadsheet, FileText, MapPin, Printer, Search, Send } from "lucide-react";
import type { TabProps } from "@/components/admin/AdminShell";
import { adminOlderOrdersAction, adminSetDeliveryFeeAction, adminSetOrderStatusAction } from "@/app/admin-actions";
import type { AdminOrder } from "@/lib/admin-types";
import { exportOrdersPdf, exportOrdersXlsx } from "@/lib/exporters";
import { buildWhatsAppMessage } from "@/lib/whatsapp";
import { latinDigits, waLink } from "@/lib/utils";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { STATUS_AR as ALL_STATUS_AR } from "@/lib/order-status";
import { printReceipt } from "@/lib/receipt";
import StaffAccessCard from "@/components/admin/StaffAccessCard";

const STATUSES = ["ALL", "AWAITING", "PENDING", "CONFIRMED", "PREPARING", "ON_THE_WAY", "DELIVERED", "CANCELLED", "EXPIRED"] as const;
const ORDER_TYPE_AR: Record<string, string> = { delivery: "دليفري", takeaway: "تيك أواي", dinein: "حجز ترابيزة في الصالة" };
const PAY_AR: Record<string, string> = { cash: "كاش", wallet: "محفظة إلكترونية", instapay: "انستا باي" };
const STATUS_AR: Record<string, string> = { ALL: "الكل", ...ALL_STATUS_AR };

const STATUS_STYLE: Record<string, string> = {
  AWAITING: "bg-amber-500/15 text-amber-600 border-amber-500/40",
  EXPIRED: "bg-ink/10 text-ink-2 border-line",
  PENDING: "bg-sky-500/15 text-sky-400 border-sky-500/40",
  CONFIRMED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  PREPARING: "bg-brand-500/15 text-brand-400 border-brand-500/40",
  ON_THE_WAY: "bg-cheese-400/15 text-cheese-300 border-cheese-400/40",
  DELIVERED: "bg-emerald-600/15 text-emerald-500 border-emerald-600/40",
  CANCELLED: "bg-red-500/15 text-red-400 border-red-500/40",
};

export default function OrdersTab({ data, refresh, patchOrder }: TabProps) {
  // a WhatsApp order message links here as /admin?order=LION-XXXX: show that order, opened
  const [linkedOrder] = useState(() => (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("order") || "").trim());
  const [q, setQ] = useState(linkedOrder);
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("ALL");
  const [openId, setOpenId] = useState<string | null>(null);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const preset = (days: number | null) => {
    if (days === null) {
      setFrom("");
      setTo("");
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFrom(iso(start));
    setTo(iso(end));
  };

  // the dashboard loads the last 30 days; older orders come in pages
  const [older, setOlder] = useState<AdminOrder[]>([]);
  const [olderLeft, setOlderLeft] = useState<boolean>(Number((data as any)?.olderOrders ?? 0) > 0);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const allOrders = useMemo(() => {
    const seen = new Set(data.orders.map((o) => o.id));
    return [...data.orders, ...older.filter((o) => !seen.has(o.id))];
  }, [data.orders, older]);
  const loadOlder = async () => {
    if (loadingOlder || allOrders.length === 0) return;
    setLoadingOlder(true);
    try {
      const minId = Math.min(...allOrders.map((o) => Number(o.id)));
      const res: any = await adminOlderOrdersAction(minId);
      if (res?.success) {
        setOlder((prev) => [...prev, ...(res.orders as AdminOrder[])]);
        setOlderLeft(Boolean(res.more));
      }
    } finally {
      setLoadingOlder(false);
    }
  };

  // the linked order starts opened until the user opens/closes something themselves
  const [linkHandled, setLinkHandled] = useState(false);
  const linkedId = useMemo(
    () => (linkedOrder ? allOrders.find((o) => o.orderNumber.toUpperCase() === linkedOrder.toUpperCase())?.id ?? null : null),
    [linkedOrder, allOrders],
  );
  const currentOpenId = !linkHandled && linkedId ? linkedId : openId;

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return allOrders.filter((o) => {
      if (status !== "ALL" && o.status !== status) return false;
      // order day in Cairo-local terms
      const day = iso(new Date(o.createdAt));
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (!query) return true;
      return [o.orderNumber, o.customerName, o.primaryPhone, o.deliveryZone].some((s) => s.toLowerCase().includes(query));
    });
  }, [allOrders, q, status, from, to]);

  // only this order changes on the screen: the dashboard is not loaded again for every status
  const patch = (id: string, p: Partial<AdminOrder>) => {
    patchOrder(id, p);
    setOlder((list) => list.map((o) => (o.id === id ? { ...o, ...p } : o)));
  };

  const changeStatus = async (id: string, next: string) => {
    const res = await adminSetOrderStatusAction(id, next).catch(() => null);
    if (!res?.success) return alert(res && "error" in res ? res.error : "تعذر الاتصال بالسيرفر، والحالة متغيرتش.");
    patch(id, { status: next });
  };

  const setFee = async (o: AdminOrder) => {
    const given = window.prompt(`سعر التوصيل المتفق عليه لطلب ${o.orderNumber} (ج.م)`);
    if (given === null) return;
    const res = await adminSetDeliveryFeeAction(o.id, Number(latinDigits(given))).catch(() => null);
    if (!res?.success) return alert(res && "error" in res ? res.error : "تعذر الاتصال بالسيرفر.");
    patch(o.id, { deliveryFee: res.deliveryFee, total: res.total, needsFee: false });
  };

  const isOwner = (data as any)?.role !== "staff";
  const staffCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const o of allOrders) if (o.handledBy) m[o.handledBy] = (m[o.handledBy] ?? 0) + 1;
    return m;
  }, [allOrders]);

  return (
    <div className="space-y-5">
      {isOwner && <StaffAccessCard accounts={(data as any)?.staffAccounts ?? []} counts={staffCounts} onChanged={() => refresh()} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">الطلبات · Orders Archive</h1>
        <div className="flex gap-2">
          <button
            onClick={() => exportOrdersXlsx(rows)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-extrabold text-emerald-400 transition hover:bg-emerald-500/25"
          >
            <FileSpreadsheet className="size-4" /> Excel
          </button>
          <button
            onClick={() => exportOrdersPdf(rows)}
            className="flex items-center gap-1.5 rounded-xl bg-red-500/15 px-4 py-2.5 text-xs font-extrabold text-red-400 transition hover:bg-red-500/25"
          >
            <FileText className="size-4" /> PDF
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-2/70" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث برقم الطلب / الاسم / الموبايل..."
            className="w-full rounded-2xl border border-line bg-surface py-3 ps-11 pe-4 text-sm font-semibold outline-none placeholder:text-ink-2/70 focus:border-brand-500"
          />
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-[11px] font-extrabold transition ${
                status === s ? "bg-brand-500 text-white" : "bg-ink/5 text-ink-2/70 hover:text-ink"
              }`}
            >
              {STATUS_AR[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-3">
        <CalendarDays className="size-4 text-brand-500" />
        <span className="text-xs font-extrabold">من</span>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-xs font-bold outline-none focus:border-brand-500" />
        <span className="text-xs font-extrabold">إلى</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-xs font-bold outline-none focus:border-brand-500" />
        <div className="flex flex-wrap gap-1.5">
          {[
            { l: "اليوم", d: 0 },
            { l: "أمس", d: 1 },
            { l: "7 أيام", d: 7 },
            { l: "30 يوم", d: 30 },
            { l: "الكل", d: null },
          ].map((x) => (
            <button
              key={x.l}
              onClick={() => (x.l === "أمس" ? (setFrom(iso(new Date(Date.now() - 86400000))), setTo(iso(new Date(Date.now() - 86400000)))) : preset(x.d))}
              className="rounded-full bg-ink/5 px-3 py-1.5 text-[11px] font-extrabold hover:bg-brand-500/15"
            >
              {x.l}
            </button>
          ))}
        </div>
        {(from || to) && <p className="w-full text-[11px] font-bold text-ink-2">الـ Excel و الـ PDF بيطلعوا للطلبات المعروضة بعد الفلتر.</p>}
      </div>

      <div className="overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="divide-y divide-white/5">
          {rows.map((o) => {
            const open = currentOpenId === o.id;
            return (
              <div key={o.id}>
                <button
                  onClick={() => {
                    setLinkHandled(true);
                    setOpenId(open ? null : o.id);
                  }} className="flex w-full flex-wrap items-center gap-3 px-4 py-3.5 text-start transition hover:bg-white/[0.03]">
                  <span className="font-mono text-xs font-extrabold text-cheese-300" dir="ltr">{o.orderNumber}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{o.customerName}</span>
                    <span className="block text-[10px] text-ink-2/70" dir="ltr">{o.primaryPhone}</span>
                  </span>
                  {isOwner && o.handledBy && (
                    <span className="flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-[10px] font-extrabold text-sky-600">
                      <UserRound className="size-3" /> {o.handledBy}
                    </span>
                  )}
                  {o.needsFee ? (
                    <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-[10px] font-extrabold text-red-600">خارج القائمة · حدد التوصيل</span>
                  ) : (
                    <span className="hidden text-xs font-semibold text-ink-2/70 sm:block">{o.deliveryZone}</span>
                  )}
                  <span className="text-sm font-extrabold text-brand-400" dir="ltr">{o.total} EGP</span>
                  <select
                    value={o.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => changeStatus(o.id, e.target.value)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-extrabold outline-none ${STATUS_STYLE[o.status]}`}
                  >
                    {STATUSES.filter((s) => s !== "ALL" && ((s !== "EXPIRED" && s !== "AWAITING") || s === o.status)).map((s) => (
                      <option key={s} value={s} className="bg-surface">{STATUS_AR[s]}</option>
                    ))}
                  </select>
                  <ChevronDown className={`size-4 text-ink-2/70 transition ${open ? "rotate-180" : ""}`} />
                </button>

                {open && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 border-t border-line bg-bg/60 px-4 py-4">
                    {(o.status === "AWAITING" || o.status === "EXPIRED") && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-500/15 p-3 text-xs font-bold text-amber-900 dark:text-amber-200">
                        <span>{o.status === "AWAITING" ? "الطلب ده مستني رسالة العميل على الواتساب." : "عدّت ساعة والعميل مأكدش على الواتساب."}</span>
                        <button onClick={() => changeStatus(o.id, "PREPARING")} className="rounded-full bg-orange-600 px-4 py-2.5 font-extrabold text-white">الرسالة وصلت، ابدأ التجهيز</button>
                      </div>
                    )}
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl bg-ink/5 p-4">
                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-widest text-ink-2/70">Items</p>
                        <ul className="space-y-1.5 text-xs">
                          {o.items.map((it, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span>
                                {it.nameAr} <span className="text-ink-2/70">× {it.qty ?? it.quantity}</span>
                                {it.flavor && <span className="ms-1.5 rounded bg-brand-500/20 px-1.5 py-0.5 text-[9px] font-bold text-brand-300">{it.flavor === "spicy" ? "حار" : "أصلي"}</span>}
                                {it.sizeLabel && <span className="ms-1.5 text-[10px] text-ink-2/70">{it.sizeLabel.split(" / ")[0]}</span>}
                              </span>
                              <span className="font-bold" dir="ltr">{(it.unitPrice ?? it.price ?? 0) * (it.qty ?? it.quantity ?? 1)}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 space-y-1 border-t border-line pt-2 text-[11px] font-bold text-ink-2">
                          <p className="flex justify-between"><span>Subtotal</span><span dir="ltr">{o.subtotal} EGP</span></p>
                          {Number(o.discount) > 0 && (
                            <p className="flex justify-between text-emerald-600"><span>خصم أول طلب</span><span dir="ltr">-{o.discount} EGP</span></p>
                          )}
                          {Number(o.pointsDiscount) > 0 && (
                            <p className="flex justify-between text-emerald-600"><span>خصم {o.pointsUsed} نقطة</span><span dir="ltr">-{o.pointsDiscount} EGP</span></p>
                          )}
                          <p className="flex justify-between">
                            <span>Delivery</span>
                            {o.needsFee ? (
                              <button onClick={() => setFee(o)} className="rounded-full bg-red-500/15 px-2.5 py-0.5 font-extrabold text-red-600">حدد سعر التوصيل</button>
                            ) : (
                              <span dir="ltr">{o.deliveryFee} EGP</span>
                            )}
                          </p>
                          <p className="flex justify-between text-brand-400"><span>Total</span><span dir="ltr">{o.total} EGP</span></p>
                        </div>
                      </div>
                      <div className="rounded-2xl bg-ink/5 p-4 text-xs leading-relaxed">
                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-widest text-ink-2/70">Delivery</p>
                        <p className="mb-2 flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                          <span className="rounded-full bg-brand-500/20 px-2.5 py-1 text-brand-300">{ORDER_TYPE_AR[o.orderType ?? "delivery"] ?? "دليفري"}</span>
                          <span className="rounded-full bg-ink/10 px-2.5 py-1">{PAY_AR[o.paymentMethod ?? "cash"] ?? "كاش"}</span>
                        </p>
                        <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-3.5 shrink-0 text-brand-400" /> {o.address}</p>
                        {o.secondaryPhone && <p className="mt-1 text-ink-2/70" dir="ltr">Alt: {o.secondaryPhone}</p>}
                        {o.notes && <p className="mt-2 rounded-lg bg-cheese-400/10 px-2.5 py-1.5 text-cheese-300">ملاحظات: {o.notes}</p>}
                        <a
                          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/15 px-3.5 py-2 text-[11px] font-extrabold text-[#25D366] transition hover:bg-[#25D366]/25"
                          href={waLink(
                            WHATSAPP_NUMBER,
                            buildWhatsAppMessage({
                              orderNumber: o.orderNumber,
                              customerName: o.customerName,
                              primaryPhone: o.primaryPhone,
                              secondaryPhone: o.secondaryPhone,
                              address: o.address,
                              mapsUrl: o.mapsLink ?? "",
                              zoneName: o.deliveryZone,
                              outOfRange: Boolean(o.needsFee),
                              items: o.items,
                              subtotal: o.subtotal,
                              discount: (Number(o.discount) || 0) + (Number(o.pointsDiscount) || 0),
                              deliveryFee: o.deliveryFee,
                              total: o.total,
                              notes: o.notes,
                            }),
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Send className="size-3.5 rtl:-scale-x-100" /> Resend to WhatsApp
                        </a>
                        <button onClick={() => printReceipt(o)} className="ms-2 mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-[11px] font-extrabold">
                          <Printer className="size-3.5" /> طباعة البون
                        </button>
                      </div>
                    </div>
                    <p className="text-[10px] text-ink-2/70" dir="ltr">
                      Created: {o.createdAt.replace("T", " ").slice(0, 16)} · Updated: {o.updatedAt.replace("T", " ").slice(0, 16)}
                    </p>
                  </motion.div>
                )}
              </div>
            );
          })}
          {rows.length === 0 && <p className="px-4 py-12 text-center text-sm text-ink-2/70">مفيش طلبات مطابقة — No matching orders.</p>}
        </div>
      </div>

      {olderLeft && (
        <button onClick={loadOlder} disabled={loadingOlder} className="w-full rounded-2xl border border-line bg-surface py-3 text-xs font-extrabold transition hover:bg-brand-500/10">
          {loadingOlder ? "جاري التحميل..." : "حمّل طلبات أقدم من 30 يوم"}
        </button>
      )}
      <p className="text-[11px] text-ink-2/70">{rows.length} orders shown · exports respect the current filter.</p>
    </div>
  );
}
