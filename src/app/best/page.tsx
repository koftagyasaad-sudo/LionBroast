import StoreChrome from "@/components/StoreChrome";
import BestSellers from "@/components/BestSellers";
import { getStorePageData } from "@/lib/server/store-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "الأكثر طلباً | بروست الأسد" };

export default async function BestPage() {
  const { cats, items, zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings}>
      <div className="pb-20 pt-24">
        <BestSellers categories={cats} items={items} data={items} />
      </div>
    </StoreChrome>
  );
}
