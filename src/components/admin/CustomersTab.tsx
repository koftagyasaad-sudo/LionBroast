"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Crown, FileSpreadsheet, FileText, LayoutGrid, MapPin, Phone, Rows3, Search, ShoppingBag, Wallet, X } from "lucide-react";
import type { AdminBundle, AdminCustomer } from "@/lib/admin-types";
import { exportCustomersPdf, exportCustomersXlsx } from "@/lib/exporters";
import { waLink } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 0 });

export default function CustomersTab({ data }: { data: AdminBundle }) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [view, setView] = useState<"cards" | "grid">("cards");
  const [open, setOpen] = useState<AdminCustomer | null>(null);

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

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return data.customers.filter((c) => {
      const day = c.createdAt.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      return !query || [c.customerCode, c.name, c.primaryPhone, c.secondaryPhone ?? ""].some((s) => s.toLowerCase().includes(query));
    });
  }, [data.customers, q, from, to]);

  const openOrders = useMemo(
    () => (open ? (data.orders ?? []).filter((o) => o.primaryPhone === open.primaryPhone) : []),
    [open, data.orders],
  );

  const totalLtv = rows.reduce((a, c) => a + c.ltv, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">العملاء · Customer CRM Hub</h1>
          <p className="mt-1 text-xs text-ink-2/70">
            {fmt(rows.length)} registered lions · combined LTV <span className="font-extrabold text-emerald-400">{fmt(totalLtv)} EGP</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportCustomersXlsx(rows)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-extrabold text-emerald-400 transition hover:bg-emerald-500/25"
          >
            <FileSpreadsheet className="size-4" /> Excel (.xlsx)
          </button>
          <button
            onClick={() => exportCustomersPdf(rows)}
            className="flex items-center gap-1.5 rounded-xl bg-red-500/15 px-4 py-2.5 text-xs font-extrabold text-red-400 transition hover:bg-red-500/25"
          >
            <FileText className="size-4" /> PDF
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-2/70" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث بالكود / الاسم / الموبايل..."
          className="w-full rounded-2xl border border-line bg-surface py-3 ps-11 pe-4 text-sm font-semibold outline-none placeholder:text-ink-2/70 focus:border-brand-500"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-3">
        <CalendarDays className="size-4 text-brand-500" />
        <span className="text-xs font-extrabold">تاريخ التسجيل من</span>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-xs font-bold outline-none focus:border-brand-500" />
        <span className="text-xs font-extrabold">إلى</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-xs font-bold outline-none focus:border-brand-500" />
        <div className="flex flex-wrap gap-1.5">
          {[
            { l: "اليوم", d: 0 },
            { l: "7 أيام", d: 7 },
            { l: "30 يوم", d: 30 },
            { l: "الكل", d: null },
          ].map((x) => (
            <button key={x.l} onClick={() => preset(x.d)} className="rounded-full bg-ink/5 px-3 py-1.5 text-[11px] font-extrabold hover:bg-brand-500/15">
              {x.l}
            </button>
          ))}
        </div>
        <div className="ms-auto flex rounded-xl bg-ink/5 p-1">
          <button onClick={() => setView("cards")} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-extrabold ${view === "cards" ? "bg-surface shadow-sm" : "text-ink-2"}`}>
            <Rows3 className="size-3.5" /> كروت
          </button>
          <button onClick={() => setView("grid")} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-extrabold ${view === "grid" ? "bg-surface shadow-sm" : "text-ink-2"}`}>
            <LayoutGrid className="size-3.5" /> Grid
          </button>
        </div>
        {(from || to) && <p className="w-full text-[11px] font-bold text-ink-2">الـ Excel و الـ PDF هيتصدروا للعملاء المعروضين دلوقتي فقط ({rows.length}).</p>}
      </div>

      {view === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {rows.map((c) => (
            <button key={c.id} onClick={() => setOpen(c)} className="card-lift rounded-2xl border border-line bg-surface p-3 text-center">
              <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-ink/5 text-sm font-extrabold">{c.ltv >= 400 ? <Crown className="size-5 text-cheese-300" /> : c.name.slice(0, 1)}</span>
              <p className="mt-2 truncate text-xs font-extrabold">{c.name}</p>
              <p className="font-mono text-[10px] font-bold text-cheese-300" dir="ltr">{c.customerCode}</p>
              <p className="mt-1 text-[10px] text-ink-2/70">{c.ordersCount} طلب · {fmt(c.ltv)} ج.م</p>
            </button>
          ))}
          {rows.length === 0 && <p className="col-span-full rounded-3xl border border-dashed border-line py-16 text-center text-sm text-ink-2/70">مفيش عملاء في الفترة دي.</p>}
        </div>
      ) : (
      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((c) => {
          const vip = c.ltv >= 400;
          return (
            <div key={c.id} onClick={() => setOpen(c)} className="card-lift cursor-pointer rounded-3xl border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`grid size-11 place-items-center rounded-2xl font-extrabold ${vip ? "golden-card text-cheese-300 border border-cheese-400/40" : "bg-ink/5 text-ink-2"}`}>
                    {vip ? <Crown className="size-5" /> : c.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">{c.name}</p>
                    <p className="font-mono text-[11px] font-bold tracking-wider text-cheese-300" dir="ltr">{c.customerCode}</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <a
                    href={waLink(c.primaryPhone, "أهلاً! معاك بروست الأسد")}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="grid size-8 place-items-center rounded-full bg-[#25D366]/15 text-[#25D366] transition hover:scale-110"
                    aria-label="whatsapp"
                  >
                    <Phone className="size-3.5" />
                  </a>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-ink/5 p-2.5">
                  <ShoppingBag className="mx-auto size-3.5 text-brand-400" />
                  <p className="mt-1 text-sm font-extrabold">{c.ordersCount}</p>
                  <p className="text-[9px] font-bold text-ink-2/70">Orders</p>
                </div>
                <div className="rounded-xl bg-ink/5 p-2.5">
                  <Wallet className="mx-auto size-3.5 text-emerald-400" />
                  <p className="mt-1 text-sm font-extrabold" dir="ltr">{fmt(c.ltv)}</p>
                  <p className="text-[9px] font-bold text-ink-2/70">LTV EGP</p>
                </div>
                <div className="rounded-xl bg-ink/5 p-2.5">
                  <p className="mt-1 text-[11px] font-extrabold leading-5">{c.zone ? c.zone.nameAr : "خارج النطاق"}</p>
                  <p className="text-[9px] font-bold text-ink-2/70">Zone</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-ink-2/70">
                <span dir="ltr">{c.primaryPhone}{c.secondaryPhone ? ` · ${c.secondaryPhone}` : ""}</span>
                <span className="truncate">{[c.street, c.landmark].filter(Boolean).join("، ")}</span>
                <span dir="ltr">Joined {c.createdAt.slice(0, 10)}</span>
              </div>
            </div>
          );
        })}
        {rows.length === 0 && (
          <p className="col-span-full rounded-3xl border border-dashed border-line py-16 text-center text-sm text-ink-2/70">
            مفيش عملاء في الفترة دي.
          </p>
        )}
      </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[90] grid place-items-center p-4" dir="rtl">
          <button aria-label="إغلاق" onClick={() => setOpen(null)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div className="relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-line bg-surface p-6 shadow-2xl">
            <button onClick={() => setOpen(null)} className="absolute end-4 top-4 grid size-9 place-items-center rounded-full bg-ink/5" aria-label="إغلاق">
              <X className="size-4" />
            </button>
            <div className="flex items-center gap-3">
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-500/15 text-xl font-black text-brand-600">{open.name.slice(0, 1)}</span>
              <div>
                <h3 className="text-lg font-extrabold">{open.name}</h3>
                <p className="font-mono text-xs font-bold text-cheese-300" dir="ltr">{open.customerCode}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-ink/5 p-3"><p className="text-lg font-black">{open.ordersCount}</p><p className="text-[10px] font-bold text-ink-2">طلبات</p></div>
              <div className="rounded-xl bg-ink/5 p-3"><p className="text-lg font-black" dir="ltr">{fmt(open.ltv)}</p><p className="text-[10px] font-bold text-ink-2">إجمالي الشراء ج.م</p></div>
              <div className="rounded-xl bg-ink/5 p-3"><p className="text-sm font-black leading-6">{open.zone ? open.zone.nameAr : "خارج النطاق"}</p><p className="text-[10px] font-bold text-ink-2">المنطقة</p></div>
            </div>
            <p className="mt-2 rounded-xl bg-brand-500/10 p-3 text-center text-sm font-extrabold">رصيد النقاط: {fmt(open.loyaltyPoints ?? 0)}{(open.discountPercent ?? 0) > 0 ? ` · خصم أول طلب ${open.discountPercent}%` : ""}</p>
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex items-center gap-2"><Phone className="size-4 text-brand-500" /><span dir="ltr">{open.primaryPhone}{open.secondaryPhone ? ` · ${open.secondaryPhone}` : ""}</span></p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-brand-500" />{[open.street, open.building, open.flat, open.landmark].filter(Boolean).join("، ") || "لا يوجد عنوان"}</p>
              <p className="flex items-center gap-2"><CalendarDays className="size-4 text-brand-500" /><span dir="ltr">سجّل في {open.createdAt.slice(0, 10)}</span></p>
            </div>
            <a
              href={waLink(open.primaryPhone, `أهلاً ${open.name}! معاك بروست الأسد 🦁\nكود بطاقة VIP بتاعتك: ${open.customerCode}\nافتحها من هنا: ${window.location.origin}/pass/${open.customerCode}`)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3 text-sm font-extrabold text-white"
            >
              <Phone className="size-4" /> ابعتله كود بطاقته على واتساب
            </a>
            <h4 className="mb-2 mt-5 text-xs font-extrabold text-ink-2">آخر طلباته</h4>
            <div className="space-y-2">
              {openOrders.length === 0 && <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-ink-2">مفيش طلبات لسه.</p>}
              {openOrders.slice(0, 15).map((o) => (
                <div key={o.id} className="rounded-xl bg-ink/5 p-3 text-xs">
                  <div className="flex items-center justify-between font-extrabold">
                    <span dir="ltr">{o.orderNumber}</span>
                    <span className="text-brand-600">{fmt(o.total)} ج.م</span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-2">{o.items.map((i) => `${i.nameAr} × ${i.quantity ?? i.qty ?? 1}`).join("، ")}</p>
                  <p className="mt-1 text-[10px] text-ink-2/70" dir="ltr">{o.createdAt.slice(0, 16).replace("T", " ")} · {o.status}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
