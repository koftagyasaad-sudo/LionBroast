import StoreChrome from "@/components/StoreChrome";
import ZonesSection from "@/components/ZonesSection";
import { getStorePageData } from "@/lib/server/store-data";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
// Rebuilt right away whenever the dashboard saves; the daily rebuild is only a safety net.
export const revalidate = 86400;

export const metadata = {
  title: "مناطق وأسعار التوصيل",
  description: "أسعار ومناطق دليفري بروست الأسد في دسوق والقرى المجاورة.",
  alternates: { canonical: "/zones" },
};

export default async function ZonesPage() {
  const { addOns, zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings} addOns={addOns}>
      <div className="pb-20 pt-20">
        <ZonesSection zones={zonesList} deliveryZones={zonesList} settings={settings} expanded />
      </div>
    </StoreChrome>
  );
}
