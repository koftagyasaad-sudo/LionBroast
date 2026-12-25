/**
 * AWAITING  the order is saved but the customer has not been seen on WhatsApp yet: not a real order so far.
 * EXPIRED   never stored: an AWAITING order nobody confirmed within the hour. Worked out when read, so no timed job is needed.
 */
export const CONFIRM_MINUTES = 60;

export const STATUS_AR: Record<string, string> = {
  AWAITING: "مستني الواتساب",
  PENDING: "تم الاستلام",
  CONFIRMED: "تم التأكيد",
  PREPARING: "في الفرن",
  ON_THE_WAY: "في السكة",
  DELIVERED: "اتسلّم",
  CANCELLED: "ملغي",
  EXPIRED: "متأكدش",
};

export function shownStatus(stored: string | null | undefined, createdAt: Date | null | undefined, now = Date.now()): string {
  const s = String(stored || "pending").toUpperCase();
  return s === "AWAITING" && createdAt && now - createdAt.getTime() >= CONFIRM_MINUTES * 60_000 ? "EXPIRED" : s;
}

/** Counts as a sale: the money came in. */
export const isSoldOrder = (status: string) => status === "DELIVERED";

/** A real order (confirmed, not cancelled), delivered or still on its way. */
export const isRealOrder = (status: string) => !["AWAITING", "EXPIRED", "CANCELLED"].includes(status);
