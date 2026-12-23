import StoreChrome from "@/components/StoreChrome";
import BestSellers from "@/components/BestSellers";
import { getStorePageData } from "@/lib/server/store-data";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
// Rebuilt right away whenever the dashboard saves; the daily rebuild is only a safety net.
export const revalidate = 86400;

export const metadata = {
  title: "الأكثر طلباً",
  description: "أكتر وجبات وساندوتشات بيطلبها عملاء بروست الأسد في دسوق.",
  alternates: { canonical: "/best" },
};

export default async function BestPage() {
  const { addOns, cats, items, zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings} addOns={addOns}>
      <div className="pb-20 pt-24">
        <BestSellers categories={cats} items={items} data={items} expanded bestIds={settings?.bestItemIds} />
      </div>
    </StoreChrome>
  );
}
