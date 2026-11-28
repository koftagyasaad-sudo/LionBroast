import StoreChrome from "@/components/StoreChrome";
import CheckoutForm from "@/components/CheckoutForm";
import { getMenuData, getPromo, getFrontendSettings } from "@/db/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = { title: "إتمام الطلب | بروست الأسد" };

export default async function CheckoutPage() {
  const [{ zones }, promo, settings] = await Promise.all([getMenuData(), getPromo(), getFrontendSettings()]);

  const zonesList = zones.map((z) => ({
    id: String(z.id),
    nameAr: z.nameAr,
    nameEn: z.nameEn,
    price: z.fee,
    fee: z.fee,
    estimatedMinutes: z.estimatedMinutes,
  }));

  return (
    <StoreChrome zones={zonesList} promo={promo ?? undefined} settings={settings}>
      <div className="mx-auto max-w-5xl px-3 pb-24 pt-28 md:px-6">
        <CheckoutForm zones={zonesList} whatsapp={String(settings?.whatsapp || "")} />
      </div>
    </StoreChrome>
  );
}
