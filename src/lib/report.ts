import { isRealOrder, isSoldOrder } from "./order-status.ts";
import { businessDay, cairoHour, shiftDay } from "./cairo-time.ts";

export interface ReportOrder {
  createdAt: string;
  status: string;
  total: number;
  orderType?: string;
  deliveryZone: string;
  items: { nameAr: string; quantity?: number; qty?: number; price?: number; unitPrice?: number }[];
}
export type Range = "today" | "yesterday" | "7" | "30";

/** First and last working day (6 AM – 6 AM) of a range, both included. */
export function rangeDays(range: Range, now: Date): [string, string] {
  const today = businessDay(now);
  if (range === "today") return [today, today];
  if (range === "yesterday") return [shiftDay(today, -1), shiftDay(today, -1)];
  return [shiftDay(today, 1 - Number(range)), today];
}

const top = (m: Map<string, { qty: number; money: number }>, n: number) =>
  [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.qty - a.qty || b.money - a.money).slice(0, n);

/** Everything on the report card, from orders that are already loaded (no extra database work). */
export function buildReport(orders: ReportOrder[], range: Range, now: Date) {
  const [from, to] = rangeDays(range, now);
  const inRange = orders.filter((o) => {
    const d = businessDay(new Date(o.createdAt));
    return d >= from && d <= to;
  });
  const good = inRange.filter((o) => isRealOrder(o.status));
  const sold = good.filter((o) => isSoldOrder(o.status));
  const sales = Math.round(sold.reduce((a, o) => a + o.total, 0));
  const items = new Map<string, { qty: number; money: number }>();
  const zones = new Map<string, { qty: number; money: number }>();
  const hours = Array.from({ length: 24 }, () => 0);
  const add = (m: typeof items, k: string, qty: number, money: number) => {
    const v = m.get(k) ?? { qty: 0, money: 0 };
    m.set(k, { qty: v.qty + qty, money: v.money + money });
  };
  for (const o of good) {
    hours[cairoHour(new Date(o.createdAt))]++;
    if ((o.orderType ?? "delivery") === "delivery") add(zones, o.deliveryZone || "غير محدد", 1, isSoldOrder(o.status) ? o.total : 0);
  }
  for (const o of sold) {
    for (const i of o.items) {
      const q = i.quantity ?? i.qty ?? 1;
      // spicy and regular are the same dish here
      add(items, i.nameAr.replace(/ - (سبايسي|عادي)$/, ""), q, q * (i.price ?? i.unitPrice ?? 0));
    }
  }
  const peak = Math.max(...hours);
  return {
    from,
    to,
    sales,
    count: good.length,
    /** real orders nobody closed yet: their money is not in `sales` */
    open: good.length - sold.length,
    cancelled: inRange.filter((o) => o.status === "CANCELLED").length,
    /** saved on the site but the WhatsApp message never came */
    unconfirmed: inRange.filter((o) => o.status === "EXPIRED").length,
    average: sold.length ? Math.round(sales / sold.length) : 0,
    items: top(items, 5),
    zones: top(zones, 5),
    hours,
    peakHour: peak > 0 ? hours.indexOf(peak) : null,
  };
}
export type Report = ReturnType<typeof buildReport>;

export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "ص" : "م"}`;

export function reportText(r: Report, title: string): string {
  return [
    `*تقرير بروست الأسد - ${title}*`,
    r.from === r.to ? r.from : `من ${r.from} لـ ${r.to}`,
    "",
    `المبيعات: ${r.sales.toLocaleString("en-US")} ج.م`,
    `الطلبات: ${r.count}${r.cancelled ? ` (واتلغى ${r.cancelled})` : ""}`,
    r.open ? `طلبات لسه ماتقفلتش (مش محسوبة في المبيعات): ${r.open}` : "",
    r.unconfirmed ? `طلبات متأكدتش على الواتساب: ${r.unconfirmed}` : "",
    `متوسط الطلب: ${r.average} ج.م`,
    r.peakHour !== null ? `ساعة الذروة: ${hourLabel(r.peakHour)}` : "",
    r.items.length ? `\n*الأكثر مبيعاً*\n${r.items.map((i, n) => `${n + 1}. ${i.name} × ${i.qty}`).join("\n")}` : "",
    r.zones.length ? `\n*أكتر المناطق*\n${r.zones.map((z, n) => `${n + 1}. ${z.name} (${z.qty})`).join("\n")}` : "",
  ]
    .filter((x, i) => x !== "" || i === 2)
    .join("\n");
}

/** Customers who used to order (2+ times) and have not for `days` days, most valuable first. */
export function lapsedCustomers<T extends { ordersCount: number; ltv: number; lastOrderAt?: string | null }>(customers: T[], days: number, now: Date): T[] {
  const limit = now.getTime() - days * 24 * 3600_000;
  return customers.filter((c) => c.ordersCount >= 2 && c.lastOrderAt && new Date(c.lastOrderAt).getTime() < limit).sort((a, b) => b.ltv - a.ltv);
}
