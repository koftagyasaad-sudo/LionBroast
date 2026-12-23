import { getMenuData, getPromo, getFrontendSettings } from "@/db/queries";
import { toItemDto } from "@/lib/dto";
import { pickAddOns } from "@/lib/add-ons";

/** Everything the inner store pages need: menu, zones, promo and site settings. */
export async function getStorePageData() {
  const [{ categories, items, zones }, promo, settings] = await Promise.all([getMenuData(), getPromo(), getFrontendSettings()]);
  const available = items.filter((i) => Boolean(i.isAvailable)).map(toItemDto);
  const cats = categories
    .map((c) => ({ id: String(c.id), nameAr: c.nameAr, nameEn: c.nameEn, sortOrder: c.sortOrder }))
    .map((c) => ({ ...c, items: available.filter((it) => it.categoryId === c.id) }))
    .filter((c) => c.items.length > 0);
  const s: any = settings || {};
  let zonesList: any[] = [];
  try {
    const raw = s.delivery_zones;
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) zonesList = parsed;
  } catch {}
  if (zonesList.length === 0) {
    zonesList = zones.map((z) => ({
      id: z.id,
      nameAr: z.nameAr,
      nameEn: z.nameEn,
      fee: z.fee,
      price: z.fee,
      deliveryFee: z.fee,
      estimatedMinutes: `${z.estimatedMinutes} دقيقة`,
    }));
  }
  return { addOns: pickAddOns(cats), cats, items: available, zonesList, promo: promo ?? undefined, settings: s };
}
