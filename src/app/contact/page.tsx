import StoreChrome from "@/components/StoreChrome";
import { BranchInfo } from "@/components/LocationBlock";
import { getStorePageData } from "@/lib/server/store-data";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
// Rebuilt right away whenever the dashboard saves; the daily rebuild is only a safety net.
export const revalidate = 86400;

export const metadata = { title: "تواصل معنا | بروست الأسد" };

export default async function ContactPage() {
  const { zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings}>
      <div className="pb-20 pt-20">
        <BranchInfo frontend={settings} settings={settings} />
      </div>
    </StoreChrome>
  );
}
