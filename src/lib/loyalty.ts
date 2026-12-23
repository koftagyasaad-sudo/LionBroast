/** Loyalty points: 1 point for every 10 EGP of delivered orders (plus the welcome bonus), spent in fixed blocks. */
export const EGP_PER_POINT = 10;

export interface LoyaltyRule {
  enabled: boolean;
  /** size of one block of points … */
  points: number;
  /** … and what it takes off the order, in EGP */
  value: number;
}
export const DEFAULT_LOYALTY: LoyaltyRule = { enabled: true, points: 200, value: 20 };

export function parseLoyalty(raw: unknown): LoyaltyRule {
  let v: any = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      v = null;
    }
  }
  if (!v || typeof v !== "object") return { ...DEFAULT_LOYALTY };
  const int = (x: unknown, d: number, min: number, max: number) => {
    const n = Math.round(Number(x));
    return Number.isFinite(n) && n >= min && n <= max ? n : d;
  };
  return { enabled: v.enabled !== false, points: int(v.points, DEFAULT_LOYALTY.points, 10, 100_000), value: int(v.value, DEFAULT_LOYALTY.value, 1, 10_000) };
}

export function pointsBalance(welcome: number, deliveredSpent: number, used: number): number {
  return Math.max(0, Math.floor(Number(welcome) || 0) + Math.floor((Number(deliveredSpent) || 0) / EGP_PER_POINT) - (Number(used) || 0));
}

/** Whole blocks only, never more than the food itself costs. */
export function redeemable(balance: number, payable: number, rule: LoyaltyRule): { points: number; value: number } {
  if (!rule.enabled) return { points: 0, value: 0 };
  const blocks = Math.max(0, Math.min(Math.floor(balance / rule.points), Math.floor(payable / rule.value)));
  return { points: blocks * rule.points, value: blocks * rule.value };
}
