import Link from "next/link";
import { db } from "@/db";
import { deliveryZones, menuItems, categories, settings } from "@/db/schema";
import Header from "@/components/Header";
import HeroSlider from "@/components/HeroSlider";
import ClawBanner from "@/components/ClawBanner";
import { resolveHeroSlides } from "@/lib/hero-defaults";
import MarqueeStrip from "@/components/MarqueeStrip";
import BestSellers from "@/components/BestSellers";
import ZonesSection from "@/components/ZonesSection";
import { BranchInfo } from "@/components/LocationBlock";
import Reveal from "@/components/motion/Reveal";
import SandwichSection from "@/components/SandwichSection";
import Footer from "@/components/Footer";
import TrustSection from "@/components/TrustSection";
import StoreOverlays from "@/components/StoreOverlays";
import ClientBoot from "@/components/ClientBoot";
import { Sparkles, Megaphone, ArrowLeft } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import { toItemDto } from "@/lib/dto";
import { readItemsLight, readSettingsLight } from "@/db/light";

// Cached and rebuilt in the background (every 5 min, or right away when the dashboard saves).
// Rebuilt right away whenever the dashboard saves; the daily rebuild is only a safety net.
export const revalidate = 86400;


export default async function HomePage() {
  const [rawCats, rawItems, rawZones, rawSettings] = await Promise.all([
    db.select().from(categories).orderBy(categories.sortOrder).catch(() => []),
    readItemsLight().catch(() => []),
    db.select().from(deliveryZones).orderBy(deliveryZones.sortOrder).catch(() => []),
    readSettingsLight().catch(() => []),
  ]);

  const settingsMap: Record<string, any> = {};
  rawSettings.forEach((s: any) => {
    settingsMap[s.key] = s.value;
  });
  // الشرائح بتتخزن كنص JSON؛ نحوّلها لمصفوفة عشان الهيرو يعرضها زي الداش بورد بالظبط
  settingsMap.heroSlides = resolveHeroSlides(settingsMap.heroSlides ?? settingsMap.hero_slides ?? null);

  // تجميع الأقسام والأصناف لضمان ظهور المنيو فوراً
  const catsWithItems = rawCats.map((cat) => ({
    ...cat,
    id: String(cat.id),
    nameAr: String(cat.nameAr || ""),
    nameEn: String(cat.nameEn || cat.nameAr || ""),
    items: rawItems
      .filter((it) => String(it.categoryId) === String(cat.id) && Boolean(it.isAvailable))
      .map(toItemDto),
  })).filter((cat: any) => cat.items.length > 0);

  const bestItems = catsWithItems.flatMap((c: any) => c.items || []);
  const SANDWICH_RE = /ساندوتش|ساندويتش|سندوتش|سندويتش|برجر|بيرجر|burger|sandwich/i;
  const sandwichCats = catsWithItems.filter((c: any) => SANDWICH_RE.test(`${c.nameAr} ${c.nameEn}`));
  const sandwichItems = (sandwichCats.length > 0 ? sandwichCats.flatMap((c: any) => c.items) : bestItems).slice(0, 12);

  // مناطق التوصيل: النسخة المتزامنة (بنصوص الوقت) أولاً، ثم الجدول المباشر
  let zonesList: any[] = [];
  try {
    if (settingsMap.delivery_zones) {
      const parsed = JSON.parse(settingsMap.delivery_zones);
      if (Array.isArray(parsed)) zonesList = parsed;
    }
  } catch {}
  if (zonesList.length === 0) {
    zonesList = rawZones.map((z: any) => ({
      id: z.id,
      nameAr: z.nameAr,
      nameEn: z.nameEn,
      fee: z.fee,
      deliveryFee: z.fee,
      estimatedMinutes: `${z.estimatedMinutes} دقيقة`,
    }));
  }

  // قراءة الإعلان الترويجي النشط
  let activePromo: any = null;
  try {
    if (settingsMap.promo) {
      activePromo = JSON.parse(settingsMap.promo);
    }
  } catch {}
  if (!activePromo && settingsMap.promo_text_ar) {
    activePromo = {
      enabled: settingsMap.promo_enabled !== "false",
      textAr: settingsMap.promo_text_ar,
      title: settingsMap.promo_text_ar,
      code: "LION",
    };
  }

  const isPromoVisible =
    Boolean(activePromo) &&
    activePromo.enabled !== false &&
    Boolean(activePromo.textAr || activePromo.title);

  const marqueeText =
    settingsMap.marqueeTextAr ||
    settingsMap.marquee_text_ar ||
    "توصيل سريع وساخن لجميع أنحاء دسوق | اطلب الآن واستمتع بالطعم الأسدي الأصلي";

  return (
    <main className="min-h-screen overflow-x-clip">
      <ClientBoot />

      {/* 1. الهيدر */}
      <Header frontend={settingsMap} settings={settingsMap} promo={activePromo} />

      {/* 2. السلايدر السينمائي */}
      <HeroSlider frontend={settingsMap} />

      {/* 3. شريط الأخبار الأفقي */}
      {String(settingsMap.marqueeEnabled ?? "true") !== "false" && (
        <MarqueeStrip marqueeAr={marqueeText} text={marqueeText} speed={String(settingsMap.marqueeSpeed || "normal")} />
      )}

      {/* 3.05 مميزات صغيرة جنب بعض تحت الشريط */}
      <TrustSection settings={settingsMap} />

      {/* 3.1 تفاصيل الفرع والتواصل — تحت الشريط مباشرة */}
      <BranchInfo frontend={settingsMap} settings={settingsMap} />

      {/* 4. إعلان الواجهة المؤقت */}
      {isPromoVisible && (
        <section className="px-3 pt-6 md:px-6" dir="rtl">
          <Reveal>
            <div className="glass-strong mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 rounded-[2rem] p-6 md:flex-row md:p-8">
              <div className="flex items-center gap-4 text-center md:text-start">
                <span className="icon-tile !size-12 shrink-0">
                  <Megaphone className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <span className="eyebrow !py-0.5 !text-[10px]">
                    <Sparkles className="size-3" strokeWidth={2} />
                    عرض مؤقت وحصري
                  </span>
                  <h3 className="mt-1.5 text-base font-extrabold leading-relaxed md:text-xl">
                    {stripEmoji(activePromo.textAr || activePromo.title)}
                  </h3>
                </div>
              </div>
              <Link href="/menu" className="btn btn-primary btn-md shrink-0">
                {stripEmoji(activePromo.btnTextAr || "اطلب العرض الآن")}
                <ArrowLeft className="size-4" strokeWidth={2} />
              </Link>
            </div>
          </Reveal>
        </section>
      )}

      {/* 5. عروض VIP — متخربشة بمخلب أسد، ونصوصها من الداش بورد */}
      <ClawBanner settings={settingsMap} />

      {/* 6. الأكثر مبيعاً */}
      {bestItems.length > 0 && (
        <section id="best">
          <BestSellers categories={catsWithItems} items={bestItems} data={bestItems} bestIds={settingsMap.bestItemIds} />
        </section>
      )}

      {/* 6.5 السندوتشات */}
      <SandwichSection items={sandwichItems} hotline={String(settingsMap.hotline || "0248813666")} />

      {/* 8. مناطق التوصيل الميدانية */}
      <section id="zones">
        <ZonesSection zones={zonesList} deliveryZones={zonesList} settings={settingsMap} />
      </section>

      {/* 10. الفوتر */}
      <Footer frontend={settingsMap} settings={settingsMap} />

      {/* السلة والنوافذ المنبثقة */}
      <StoreOverlays zones={zonesList} promo={activePromo} whatsapp={String(settingsMap.whatsapp || "")} />
    </main>
  );
}
