"use client";

import { useMemo, useState } from "react";
import { BarChart3, Check, Copy, MessageCircle, UserRoundX } from "lucide-react";
import type { AdminCustomer, AdminOrder } from "@/lib/admin-types";
import { buildReport, hourLabel, lapsedCustomers, reportText, type Range } from "@/lib/report";
import { DAY_STARTS_AT } from "@/lib/cairo-time";
import { waLink } from "@/lib/utils";

const RANGES: { id: Range; label: string }[] = [
  { id: "today", label: "النهارده" },
  { id: "yesterday", label: "امبارح" },
  { id: "7", label: "آخر 7 أيام" },
  { id: "30", label: "آخر 30 يوم" },
];
const n = (v: number) => v.toLocaleString("en-US");
/** hours in the order of the working day: 6 AM … 5 AM */
const DAY = Array.from({ length: 24 }, (_, i) => (i + DAY_STARTS_AT) % 24);

function Ranked({ title, rows, unit }: { title: string; rows: { name: string; qty: number; money: number }[]; unit: string }) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-extrabold text-ink-2">{title}</h4>
      {rows.length === 0 && <p className="text-xs font-semibold text-ink-2">مفيش بيانات في الفترة دي.</p>}
      <ol className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={r.name} className="flex items-baseline gap-2 text-sm">
            <span className="w-4 text-xs font-bold text-ink-2">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-bold">{r.name}</span>
            <span className="font-extrabold">{n(r.qty)} {unit}</span>
            <span className="w-20 text-end text-xs font-semibold text-ink-2">{n(Math.round(r.money))} ج.م</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Sales report for a period + customers worth winning back. Worked out in the browser from data that is already loaded. */
export default function ReportCard({ orders, customers }: { orders: AdminOrder[]; customers: AdminCustomer[] }) {
  const [range, setRange] = useState<Range>("today");
  const [copied, setCopied] = useState(false);
  const [now] = useState(() => new Date());
  const r = useMemo(() => buildReport(orders, range, now), [orders, range, now]);
  const lapsed = useMemo(() => lapsedCustomers(customers, 30, now), [customers, now]);
  const max = Math.max(1, ...r.hours);
  const title = RANGES.find((x) => x.id === range)!.label;

  const copy = async () => {
    await navigator.clipboard.writeText(reportText(r, title)).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="space-y-6 rounded-3xl border border-line bg-surface p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-extrabold"><BarChart3 className="size-5 text-orange-500" /> التقرير</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGES.map((x) => (
            <button key={x.id} onClick={() => setRange(x.id)} aria-pressed={range === x.id} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${range === x.id ? "bg-orange-600 text-white" : "bg-ink/5"}`}>{x.label}</button>
          ))}
          <button onClick={copy} className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-extrabold">
            {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />} {copied ? "اتنسخ" : "انسخ للواتساب"}
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {[
          ["المبيعات (اتسلّم)", `${n(r.sales)} ج.م`],
          ["الطلبات", n(r.count)],
          ["لسه مفتوحة", n(r.open)],
          ["متوسط الطلب", `${n(r.average)} ج.م`],
          ["ملغي", n(r.cancelled)],
          ["متأكدش", n(r.unconfirmed)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-ink/5 p-4">
            <dt className="text-xs font-bold text-ink-2">{k}</dt>
            <dd className="mt-1 text-xl font-black">{v}</dd>
          </div>
        ))}
      </dl>

      <figure className="space-y-2">
        <figcaption className="text-xs font-extrabold text-ink-2">
          الطلبات على ساعات اليوم{r.peakHour !== null && <> · الذروة الساعة <b className="text-ink">{hourLabel(r.peakHour)}</b> ({r.hours[r.peakHour]} طلب)</>}
        </figcaption>
        <div className="flex h-28 items-end gap-0.5 border-b border-line" dir="ltr">
          {DAY.map((h) => (
            <div key={h} className="group relative flex h-full flex-1 items-end" tabIndex={0} aria-label={`${hourLabel(h)}: ${r.hours[h]} طلب`}>
              <span className="w-full rounded-t bg-[#ea580c] transition-opacity group-hover:opacity-75" style={{ height: `${(r.hours[h] / max) * 100}%` }} />
              <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] font-bold text-bg group-hover:block group-focus:block" dir="rtl">{hourLabel(h)}: {r.hours[h]}</span>
            </div>
          ))}
        </div>
        <div className="flex text-[10px] font-semibold text-ink-2" dir="ltr">
          {DAY.map((h, i) => <span key={h} className="flex-1 overflow-visible whitespace-nowrap">{i % 6 === 0 ? <bdi dir="rtl">{hourLabel(h)}</bdi> : ""}</span>)}
        </div>
      </figure>

      <div className="grid gap-6 md:grid-cols-2">
        <Ranked title="الأكثر مبيعاً" rows={r.items} unit="قطعة" />
        <Ranked title="أكتر المناطق طلباً" rows={r.zones} unit="طلب" />
      </div>

      {customers.length > 0 && (
        <div className="space-y-2 border-t border-line pt-5">
          <h4 className="flex items-center gap-2 text-sm font-extrabold"><UserRoundX className="size-4 text-orange-500" /> عملاء بطلوا يطلبوا ({n(lapsed.length)})</h4>
          <p className="text-xs font-semibold text-ink-2">طلبوا مرتين أو أكتر وعدّى 30 يوم من غير طلب. رسالة بسيطة ممكن ترجعهم.</p>
          <ul className="divide-y divide-line">
            {lapsed.slice(0, 10).map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate font-bold">{c.name}</span>
                <span className="text-xs font-semibold text-ink-2">{c.ordersCount} طلبات · {n(c.ltv)} ج.م</span>
                <a href={waLink(c.primaryPhone, `أهلاً ${c.name} 🦁\nوحشتنا في بروست الأسد! المنيو مستنيك هنا:\n${window.location.origin}/menu`)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full bg-[#25D366]/15 px-3 py-1.5 text-xs font-extrabold text-[#15803d]">
                  <MessageCircle className="size-3.5" /> رسالة
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
