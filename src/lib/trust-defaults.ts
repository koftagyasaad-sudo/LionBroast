/** "Why us" pills + feature cards shown near the bottom of the homepage; editable from the dashboard. */
export type TrustPill = { icon: string; text: string };
export type FeatureCard = { icon: string; title: string; sub: string };

export const TRUST_ICONS = ["clock", "star", "shield", "leaf", "chef", "flame", "bike", "heart", "award", "smile"] as const;
export const TRUST_ICON_AR: Record<string, string> = {
  clock: "ساعة",
  star: "نجمة",
  shield: "درع",
  leaf: "ورقة",
  chef: "شيف",
  flame: "نار",
  bike: "موتوسيكل",
  heart: "قلب",
  award: "ميدالية",
  smile: "ابتسامة",
};

export const DEFAULT_TRUST_PILLS: TrustPill[] = [
  { icon: "clock", text: "يوصلك في ٣٠-٤٥ دقيقة" },
  { icon: "star", text: "٤.٩ من +٢٬٤٠٠ تقييم" },
  { icon: "shield", text: "دجاج طازج يومياً" },
];

export const DEFAULT_FEATURE_CARDS: FeatureCard[] = [
  { icon: "leaf", title: "مكونات طازجة", sub: "تتجهز يومياً" },
  { icon: "chef", title: "تتبيلة سرية", sub: "وصفة الأسد الأصلية" },
  { icon: "flame", title: "قرمشة عالية", sub: "بروست ساخن" },
  { icon: "bike", title: "توصيل سريع", sub: "لحد باب بيتك" },
];

function parseList(raw: unknown): any[] | null {
  let v = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return null;
    }
  }
  return Array.isArray(v) ? v : null;
}

export function resolveTrustPills(raw: unknown): TrustPill[] {
  const list = parseList(raw);
  if (!list) return DEFAULT_TRUST_PILLS;
  return list
    .map((x) => ({ icon: String(x?.icon || "star"), text: String(x?.text || "").trim() }))
    .filter((x) => x.text);
}

export function resolveFeatureCards(raw: unknown): FeatureCard[] {
  const list = parseList(raw);
  if (!list) return DEFAULT_FEATURE_CARDS;
  return list
    .map((x) => ({ icon: String(x?.icon || "star"), title: String(x?.title || "").trim(), sub: String(x?.sub || "").trim() }))
    .filter((x) => x.title);
}
