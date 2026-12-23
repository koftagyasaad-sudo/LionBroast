/** Cairo clock helpers (no dependencies, same result on the server, in the browser and in tests). */

const FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export interface CairoParts {
  y: number;
  m: number;
  d: number;
  h: number;
  min: number;
  /** minutes ahead of UTC: 120 in winter, 180 while summer time is on */
  offset: number;
}

export function cairoParts(date: Date): CairoParts {
  const p: Record<string, number> = {};
  for (const x of FMT.formatToParts(date)) if (x.type !== "literal") p[x.type] = Number(x.value);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const offset = Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60_000);
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute, offset };
}

/** Egypt's summer time is on. */
export const isCairoSummer = (date: Date) => cairoParts(date).offset >= 180;

/** The restaurant closes at 3–4 AM, so its working day runs from 6 AM to 6 AM. */
export const DAY_STARTS_AT = 6;

/** "2026-12-23": the working day this moment belongs to (1 AM still belongs to the evening before). */
export function businessDay(date: Date): string {
  const p = cairoParts(new Date(date.getTime() - DAY_STARTS_AT * 3600_000));
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** The moment the current working day started (6 AM Cairo). */
export function businessDayStart(now: Date): Date {
  const [y, m, d] = businessDay(now).split("-").map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, DAY_STARTS_AT) - cairoParts(now).offset * 60_000);
  // the clock may have changed between 6 AM and now
  const fix = cairoParts(now).offset - cairoParts(guess).offset;
  return new Date(guess.getTime() + fix * 60_000);
}

export const cairoHour = (date: Date) => cairoParts(date).h;

export function shiftDay(day: string, by: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + by)).toISOString().slice(0, 10);
}
