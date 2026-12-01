import StoreChrome from "@/components/StoreChrome";
import BestSellers from "@/components/BestSellers";
import { getStorePageData } from "@/lib/server/store-data";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
export const revalidate = 300;

export const metadata = { title: "الأكثر طلباً | بروست الأسد" };

export default async function BestPage() {
  const { cats, items, zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings}>
      <div className="pb-20 pt-24">
        <BestSellers categories={cats} items={items} data={items} expanded />
      </div>
    </StoreChrome>
  );
}
