/** Official delivery price list (name, fee in EGP). Source: the printed price list. */
export const OFFICIAL_ZONES: { nameAr: string; fee: number }[] = [
  { nameAr: "داخل دسوق", fee: 30 },
  { nameAr: "الصالحية", fee: 30 },
  { nameAr: "أرض المعلمين", fee: 30 },
  { nameAr: "الكوبري العلوي", fee: 40 },
  { nameAr: "عزبة البدلة", fee: 50 },
  { nameAr: "الجزيرة", fee: 40 },
  { nameAr: "الرحمانية", fee: 60 },
  { nameAr: "عزبة مفتاح", fee: 40 },
  { nameAr: "عزبة علام", fee: 35 },
  { nameAr: "شباس عميرة", fee: 220 },
  { nameAr: "محلة مالك", fee: 70 },
  { nameAr: "دمنكة", fee: 90 },
  { nameAr: "كفر السودان", fee: 100 },
  { nameAr: "شباس الشهداء", fee: 130 },
  { nameAr: "شباس الملح", fee: 120 },
  { nameAr: "أبو المجد", fee: 100 },
  { nameAr: "جماجمون", fee: 65 },
  { nameAr: "سنهور المدينة", fee: 100 },
  { nameAr: "كفر الجزاير", fee: 210 },
  { nameAr: "كفر العرب", fee: 70 },
  { nameAr: "درشابة", fee: 80 },
  { nameAr: "العجوزين", fee: 160 },
  { nameAr: "سمخراط", fee: 100 },
  { nameAr: "أبيوقا", fee: 125 },
  { nameAr: "محي بيك", fee: 60 },
  { nameAr: "كفر إبراهيم", fee: 40 },
  { nameAr: "عزبة الفار", fee: 70 },
  { nameAr: "محلة أبو علي", fee: 80 },
  { nameAr: "عزبة عبد الجواد", fee: 120 },
  { nameAr: "كفرمجر", fee: 100 },
  { nameAr: "محلة دياي", fee: 150 },
  { nameAr: "منية سلامة", fee: 120 },
  { nameAr: "عزبة سليمان", fee: 85 },
  { nameAr: "عزبة الدقدوقي", fee: 85 },
  { nameAr: "كفر غنيم", fee: 90 },
  { nameAr: "عزبة الوكيل", fee: 150 },
  { nameAr: "عزبة يوسف", fee: 130 },
  { nameAr: "الصافية", fee: 140 },
];

export function etaLabel(fee: number): string {
  if (fee <= 50) return "20-30 دقيقة";
  if (fee <= 100) return "30-45 دقيقة";
  return "45-60 دقيقة";
}

/** Puts the "داخل دسوق" zone (if any) first and keeps the rest in their original order. */
export function pinDessouk<T extends { nameAr?: string; name?: string }>(list: T[]): T[] {
  const isIn = (z: T) => String(z.nameAr ?? z.name ?? "").includes("داخل دسوق");
  return [...list.filter(isIn), ...list.filter((z) => !isIn(z))];
}
