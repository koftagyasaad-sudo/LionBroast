/** Single source of truth for the default hero slides (site + admin read the same thing). */
export const DEFAULT_HERO_SLIDES = [
  {
    id: "slide-1",
    badge: "ساندوتش جديد",
    title: "سيمبا",
    subtitle: "قطعة صدر الدجاج المتبل بالخلطة السرية مع صوص شيدر وصوص الأسد ومايونيز.",
    image: "/img/sandwiches/cut-simba.webp",
    cutout: true,
    cta1Text: "اطلب الآن",
    cta1Link: "/menu",
    cta2Text: "شوف المنيو",
    cta2Link: "/menu",
  },
  {
    id: "slide-2",
    badge: "ساندوتش جديد",
    title: "تشيكن كينج",
    subtitle: "طبقتين دجاج مقرمش مع سموك بيف وتركي ومايونيز وصوص شيدر وصوص الأسد.",
    image: "/img/sandwiches/cut-chicken-king.webp",
    cutout: true,
    cta1Text: "اطلب الآن",
    cta1Link: "/menu",
    cta2Text: "شوف المنيو",
    cta2Link: "/menu",
  },
  {
    id: "slide-3",
    badge: "ساندوتش جديد",
    title: "هوت سكار",
    subtitle: "دجاج مقرمش بالخلطة السرية مع تايجر صوص وصوص شيدر وتركي وصوص الأسد.",
    image: "/img/sandwiches/cut-hot-scar.webp",
    cutout: true,
    cta1Text: "اطلب الآن",
    cta1Link: "/menu",
    cta2Text: "المنيو كامل",
    cta2Link: "/menu",
  },
];

/** Accepts an array or a JSON string (how settings are stored); returns a usable slide list. */
export function resolveHeroSlides(raw: unknown): any[] {
  let v: any = raw;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      v = null;
    }
  }
  const list = Array.isArray(v) && v.length > 0 ? v : DEFAULT_HERO_SLIDES;
  return list.map((s: any) => ({
    ...s,
    cutout: s.cutout ?? /\/cut-[^/]*$/.test(String(s.image || "")),
  }));
}
