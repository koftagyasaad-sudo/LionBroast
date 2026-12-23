import { Suspense } from "react";
import StoreChrome from "@/components/StoreChrome";
import MenuExplorer from "@/components/MenuExplorer";
import HeroSlider from "@/components/HeroSlider";
import { getMenuData, getPromo, getFrontendSettings } from "@/db/queries";
import { toItemDto } from "@/lib/dto";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
// Rebuilt right away whenever the dashboard saves; the daily rebuild is only a safety net.
export const revalidate = 86400;


export default async function MenuPage() {
  const [{ categories, items, zones }, promo, settings] = await Promise.all([
    getMenuData(),
    getPromo(),
    getFrontendSettings(),
  ]);

  const available = items.filter((i) => Boolean(i.isAvailable)).map(toItemDto);
  const cats = categories.map((c) => ({
    id: String(c.id),
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    sortOrder: c.sortOrder,
  }));
  const zonesList = zones.map((z) => ({
    id: z.id,
    nameAr: z.nameAr,
    nameEn: z.nameEn,
    price: z.fee,
    fee: z.fee,
    estimatedMinutes: z.estimatedMinutes,
  }));

  return (
    <StoreChrome zones={zonesList} promo={promo ?? undefined} settings={settings}>
      <HeroSlider frontend={{ heroSlides: settings?.heroSlides ?? null }} />
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-4 md:px-8">
        <Suspense fallback={null}>
          <MenuExplorer categories={cats} items={available} hours={settings?.storeHours} />
        </Suspense>
      </div>
    </StoreChrome>
  );
}
