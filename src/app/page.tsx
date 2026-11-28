import Link from "next/link";
import { db } from "@/db";
import { deliveryZones, menuItems, categories, settings } from "@/db/schema";
import Header from "@/components/Header";
import HeroSlider from "@/components/HeroSlider";
import { resolveHeroSlides } from "@/lib/hero-defaults";
import MarqueeStrip from "@/components/MarqueeStrip";
import BestSellers from "@/components/BestSellers";
import MenuPreview from "@/components/MenuPreview";
import ZonesSection from "@/components/ZonesSection";
import { BranchInfo } from "@/components/LocationBlock";
import Reveal from "@/components/motion/Reveal";
import SandwichSection from "@/components/SandwichSection";
import Footer from "@/components/Footer";
import StoreOverlays from "@/components/StoreOverlays";
import ClientBoot from "@/components/ClientBoot";
import { Sparkles, Megaphone, ArrowLeft, UtensilsCrossed } from "lucide-react";
import { stripEmoji } from "@/lib/text";
import { toItemDto } from "@/lib/dto";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function HomePage() {
  const [rawCats, rawItems, rawZones, rawSettings] = await Promise.all([
    db.select().from(categories).orderBy(categories.sortOrder).catch(() => []),
    db.select().from(menuItems).orderBy(menuItems.sortOrder).catch(() => []),
    db.select().from(deliveryZones).orderBy(deliveryZones.sortOrder).catch(() => []),
    db.select().from(settings).catch(() => []),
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
                اطلب العرض الآن
                <ArrowLeft className="size-4" strokeWidth={2} />
              </Link>
            </div>
          </Reveal>
        </section>
      )}

      {/* 5. سكشن مميزات وعروض VIP — طالع من مخلب أسد */}
      <section className="px-3 py-8 md:px-6" dir="rtl">
        <Reveal>
          <div className="mx-auto max-w-6xl drop-shadow-[0_30px_40px_rgba(234,88,12,0.45)]">
            <div
              className="relative overflow-hidden bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700 p-8 text-white md:p-12 md:ps-[16%]"
              style={{
                clipPath:
                  "polygon(3% 0, 100% 0, 100% 100%, 3% 100%, 0 88%, 0 84%, 22% 77%, 0 80%, 0 64%, 0 60%, 22% 53%, 0 56%, 0 40%, 0 36%, 22% 29%, 0 32%, 0 12%)",
              }}
            >
              <div className="pointer-events-none absolute -end-10 -bottom-24 size-72 rounded-full bg-white/15 blur-3xl" />
              <div className="relative z-10 max-w-2xl space-y-4">
                <span className="inline-flex items-center rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-xs font-bold backdrop-blur">
                  عروض ومميزات بروست الأسد VIP
                </span>
                <h2 className="heading text-2xl sm:text-3xl md:text-4xl">أكبر قطعة بروست في دسوق.. قرمشة وتتبيلة ملهاش زي!</h2>
                <p className="text-sm font-medium leading-relaxed text-white/90 md:text-base">
                  اطلب دلوقتي من المنيو واستمتع بأقوى عروض التوفير العائلية والفردية، توصيل سريع وسخن لحد باب بيتك في دسوق وجميع القرى المجاورة.
                </p>
                <Link href="/menu" className="btn btn-lg bg-white text-brand-700 shadow-lg hover:bg-brand-50">
                  <UtensilsCrossed className="size-4" strokeWidth={1.9} />
                  اطلب الآن
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 6. الأكثر مبيعاً */}
      {bestItems.length > 0 && (
        <section id="best">
          <BestSellers categories={catsWithItems} items={bestItems} data={bestItems} />
        </section>
      )}

      {/* 6.5 السندوتشات */}
      <SandwichSection items={sandwichItems} hotline={String(settingsMap.hotline || "0248813666")} />

      {/* 7. سكشن المنيو */}
      <section id="menu">
        {catsWithItems.length > 0 ? (
          <MenuPreview categories={catsWithItems} />
        ) : (
          <div className="mx-auto max-w-6xl px-3 py-14 text-center" dir="rtl">
            <div className="glass-strong mx-auto max-w-xl rounded-[2rem] p-10">
              <span className="icon-tile mx-auto !size-14">
                <UtensilsCrossed className="size-6" strokeWidth={1.5} />
              </span>
              <h3 className="mt-4 text-xl font-extrabold">جاري تجهيز وتحديث قائمة الطعام</h3>
              <p className="mt-2 text-xs text-ink-2">قريباً هتلاقي كل الأصناف هنا. تابعنا أو كلمنا على الخط الساخن.</p>
            </div>
          </div>
        )}
      </section>

      {/* 8. مناطق التوصيل الميدانية */}
      <section id="zones">
        <ZonesSection zones={zonesList} deliveryZones={zonesList} settings={settingsMap} />
      </section>

      {/* 10. الفوتر */}
      <Footer frontend={settingsMap} settings={settingsMap} />

      {/* السلة والنوافذ المنبثقة */}
      <StoreOverlays zones={zonesList} promo={activePromo} />
    </main>
  );
}
