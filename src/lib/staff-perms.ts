/** Admin tabs the owner can open up to a staff account (orders is always available). */
export const STAFF_PERM_KEYS = ["overview", "customers", "menu", "frontend", "ops", "reviews"] as const;
export type StaffPerm = (typeof STAFF_PERM_KEYS)[number];

export const STAFF_PERM_LABELS: Record<StaffPerm, string> = {
  overview: "نظرة عامة (الإيرادات والإحصائيات)",
  customers: "العملاء CRM",
  menu: "إدارة المنيو",
  frontend: "إعدادات الواجهة والسلايدر",
  ops: "المناطق والإعلانات",
  reviews: "طلب تقييم العملاء (واتساب)",
};

export function cleanPerms(input: unknown): StaffPerm[] {
  if (!Array.isArray(input)) return [];
  return STAFF_PERM_KEYS.filter((k) => input.includes(k));
}
