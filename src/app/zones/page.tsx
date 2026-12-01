import StoreChrome from "@/components/StoreChrome";
import ZonesSection from "@/components/ZonesSection";
import { getStorePageData } from "@/lib/server/store-data";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
export const revalidate = 300;

export const metadata = { title: "مناطق وأسعار التوصيل | بروست الأسد" };

export default async function ZonesPage() {
  const { zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings}>
      <div className="pb-20 pt-20">
        <ZonesSection zones={zonesList} deliveryZones={zonesList} settings={settings} expanded />
      </div>
    </StoreChrome>
  );
}
