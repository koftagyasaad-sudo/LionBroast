import StoreChrome from "@/components/StoreChrome";
import { getStorePageData } from "@/lib/server/store-data";
import { waLink } from "@/lib/utils";

export const revalidate = 86400;

export const metadata = {
  title: "سياسة الخصوصية",
  description: "إيه البيانات اللي بروست الأسد بياخدها منك، وبيستخدمها في إيه.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS: { h: string; p: string[] }[] = [
  {
    h: "بناخد إيه؟",
    p: [
      "لما تطلب أو تسجل في كارت الولاء: اسمك ورقم موبايلك. ولو الطلب دليفري: عنوانك ومنطقتك. وبنحتفظ بتفاصيل طلباتك عشان نجهزها ونحسب نقاطك.",
      "سلتك وعنوانك المحفوظ واختياراتك (زي المظهر والصوت) متخزنين على جهازك انت، مش عندنا.",
    ],
  },
  {
    h: "بنستخدمها في إيه؟",
    p: [
      "تجهيز طلبك وتوصيله، والتواصل معاك بخصوصه على التليفون أو الواتساب، وحساب نقاطك وخصوماتك. وممكن نبعتلك رسالة نسألك فيها عن رأيك في الطلب.",
      "مش بنبيع بياناتك لحد. اللي بيشوفها فريق المطعم اللي بيجهز الطلب ويوصله، والشركات اللي بتستضيف الموقع وقاعدة بياناته.",
    ],
  },
  {
    h: "أدوات القياس",
    p: [
      "ممكن نستخدم أداة قياس من شركة ميتا (فيسبوك وانستجرام) عشان نعرف إعلاناتنا بتجيب طلبات ولا لأ. الأداة بتسجل زيارة الصفحات وإضافة صنف للسلة وقيمة الطلب، ومش بنبعتلها اسمك ولا رقمك ولا عنوانك.",
      "تقدر توقفها من إعدادات الإعلانات في حسابك على فيسبوك، أو من إعدادات الخصوصية في المتصفح.",
    ],
  },
  {
    h: "حقك",
    p: ["تقدر في أي وقت تطلب تعرف بياناتك المسجلة عندنا أو تصححها أو تمسحها. كلمنا من نفس الرقم المسجل عشان نتأكد إن الطلب منك."],
  },
];

export default async function PrivacyPage() {
  const { addOns, zonesList, promo, settings } = await getStorePageData();
  return (
    <StoreChrome zones={zonesList} promo={promo} settings={settings} addOns={addOns}>
      <article className="mx-auto max-w-2xl space-y-7 px-4 pb-20 pt-28" dir="rtl">
        <h1 className="heading text-3xl">سياسة الخصوصية</h1>
        {SECTIONS.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="text-lg font-extrabold">{s.h}</h2>
            {s.p.map((t) => (
              <p key={t} className="text-sm leading-loose text-ink-2">{t}</p>
            ))}
          </section>
        ))}
        <a href={waLink(String(settings?.whatsapp || "201034419424"), "أهلاً، عندي طلب بخصوص بياناتي على الموقع")} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-md">
          كلمنا على واتساب
        </a>
      </article>
    </StoreChrome>
  );
}
