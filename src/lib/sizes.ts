export interface Size {
  name: string;
  price: number;
}

/** Sizes are stored as a JSON string in menu_items.sizes. */
export function parseSizes(raw: unknown): Size[] {
  let v: unknown = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(v)) return [];
  return v
    .map((s: any) => ({ name: String(s?.name ?? "").trim().slice(0, 40), price: Number(s?.price) }))
    .filter((s) => s.name && Number.isFinite(s.price) && s.price >= 0)
    .slice(0, 8);
}
