/** "اختيارات الأسود المفضلة": the dashboard stores an ordered list of item ids in the `bestItemIds` setting. */
export const MAX_BEST_PICKS = 8;
/** What the homepage showed before the dashboard control existed: the first four menu items. */
export const DEFAULT_BEST_COUNT = 4;

/** Reads the saved list (a JSON string or an array) into a clean list of unique ids. */
export function parseBestIds(raw: unknown): string[] {
  let v: unknown = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of v) {
    const id = String(x ?? "").trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out.slice(0, MAX_BEST_PICKS);
}

/**
 * Picks the items to show. With a saved list, only those items appear, in the saved order
 * (deleted or unavailable ones are skipped). With no saved list, the first four items show as before.
 */
export function pickBestItems<T extends { id?: string | number }>(items: T[], raw: unknown): T[] {
  const ids = parseBestIds(raw);
  if (ids.length === 0) return items.slice(0, DEFAULT_BEST_COUNT);
  const byId = new Map(items.map((it) => [String(it.id), it]));
  const picked = ids.map((id) => byId.get(id)).filter((it): it is T => Boolean(it));
  // every saved item is gone or unavailable: fall back instead of showing an empty section
  return picked.length > 0 ? picked : items.slice(0, DEFAULT_BEST_COUNT);
}
