import StoreChrome from "@/components/StoreChrome";
import { BranchInfo } from "@/components/LocationBlock";
import { getStorePageData } from "@/lib/server/store-data";

export const dynamic = "force-dynamic";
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
