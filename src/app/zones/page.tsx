import StoreChrome from "@/components/StoreChrome";
import ZonesSection from "@/components/ZonesSection";
import { getStorePageData } from "@/lib/server/store-data";

export const dynamic = "force-dynamic";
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
