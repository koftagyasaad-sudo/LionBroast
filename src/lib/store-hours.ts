import { cairoParts, isCairoSummer } from "./cairo-time.ts";

/** Opening hours as set in the dashboard. Closing time follows Egypt's summer time by itself. */
export interface StoreHours {
  open: string;
  closeWinter: string;
  closeSummer: string;
  /** auto = follow the clock, busy = open but slower than usual, closed = stopped by hand */
  mode: "auto" | "busy" | "closed";
  /** optional line shown to customers while busy / closed */
  note: string;
}

export const DEFAULT_HOURS: StoreHours = { open: "10:00", closeWinter: "03:00", closeSummer: "04:00", mode: "auto", note: "" };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseStoreHours(raw: unknown): StoreHours {
  let v: any = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      v = null;
    }
  }
  if (!v || typeof v !== "object") return { ...DEFAULT_HOURS };
  const t = (x: unknown, d: string) => (typeof x === "string" && TIME.test(x) ? x : d);
  return {
    open: t(v.open, DEFAULT_HOURS.open),
    closeWinter: t(v.closeWinter, DEFAULT_HOURS.closeWinter),
    closeSummer: t(v.closeSummer, DEFAULT_HOURS.closeSummer),
    mode: v.mode === "busy" || v.mode === "closed" ? v.mode : "auto",
    note: String(v.note ?? "").trim().slice(0, 140),
  };
}

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** "03:00" → "3 فجراً" */
export function timeLabel(t: string): string {
  const h = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const part = h === 0 ? "منتصف الليل" : h < 6 ? "فجراً" : h < 12 ? "صباحاً" : h < 15 ? "ظهراً" : h < 18 ? "عصراً" : "مساءً";
  return `${h12}${m === "00" ? "" : `:${m}`} ${part}`;
}

export const closeTime = (hours: StoreHours, now: Date) => (isCairoSummer(now) ? hours.closeSummer : hours.closeWinter);

/** "يومياً من 10 صباحاً حتى 3 فجراً" */
export const hoursText = (hours: StoreHours, now: Date) => `يومياً من ${timeLabel(hours.open)} حتى ${timeLabel(closeTime(hours, now))}`;
export const hoursShort = (hours: StoreHours, now: Date) => `${timeLabel(hours.open)} حتى ${timeLabel(closeTime(hours, now))}`;

export interface StoreStatus {
  open: boolean;
  busy: boolean;
  /** line for the customer, empty when everything is normal */
  message: string;
}

export function storeStatus(hours: StoreHours, now: Date): StoreStatus {
  if (hours.mode === "closed") {
    return { open: false, busy: false, message: hours.note || "وقفنا استقبال الطلبات مؤقتاً. جرّب بعد شوية." };
  }
  const p = cairoParts(now);
  const cur = p.h * 60 + p.min;
  const from = mins(hours.open);
  const to = mins(closeTime(hours, now));
  const open = from === to ? true : from < to ? cur >= from && cur < to : cur >= from || cur < to;
  if (!open) return { open: false, busy: false, message: `إحنا قافلين دلوقتي، وبنفتح ${timeLabel(hours.open)}. جهّز سلتك وابعت الطلب أول ما نفتح.` };
  if (hours.mode === "busy") return { open: true, busy: true, message: hours.note || "عندنا ضغط طلبات دلوقتي، فالتوصيل ممكن ياخد وقت أطول من العادي." };
  return { open: true, busy: false, message: "" };
}
