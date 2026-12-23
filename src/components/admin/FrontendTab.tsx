"use client";

import { useState } from "react";
import { saveFrontendSettingsAction, savePromoAction } from "@/app/admin-actions";
import {
  Save,
  Image as ImageIcon,
  Check,
  Building2,
  MapPin,
  Clock,
  Upload,
  Trash2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Plus,
  Sliders,
  FileText,
  Phone,
  Sparkles,
  MessageCircle,
  PhoneCall,
} from "lucide-react";

function compressImage(file: File, maxWidth = 900, quality = 0.65): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

import { resolveHeroSlides } from "@/lib/hero-defaults";
import { parseBestIds } from "@/lib/best-picks";
import BestPicker from "@/components/admin/BestPicker";
import { normalizeMapsUrl, latinDigits } from "@/lib/utils";
import { SOCIALS, SocialIcon } from "@/components/SocialIcons";
import { TRUST_ICONS, TRUST_ICON_AR, resolveFeatureCards, resolveTrustPills, type FeatureCard, type TrustPill } from "@/lib/trust-defaults";

export default function FrontendTab(props: any) {
  const initialData = props?.data?.frontend || props?.data?.settings || {};

  const linkOptions: { value: string; label: string }[] = [
    { value: "/menu", label: "المنيو كله" },
    { value: "/", label: "الصفحة الرئيسية" },
    ...((props?.data?.categories ?? []) as any[]).map((c) => ({ value: `/menu?c=${c.id}`, label: `قسم: ${c.nameAr ?? c.name}` })),
    ...((props?.data?.menuItems ?? props?.data?.items ?? []) as any[]).map((i) => ({ value: `/menu?i=${i.id}`, label: `وجبة: ${i.nameAr ?? i.name}` })),
  ];

  let initialSlides: any[] = resolveHeroSlides(null);

  try {
    initialSlides = resolveHeroSlides(initialData.heroSlides ?? initialData.hero_slides ?? null);
  } catch {}

  const [slides, setSlides] = useState<any[]>(initialSlides);

  const [form, setForm] = useState({
    // هوية المطعم والشعار
    brandNameAr: initialData.brandNameAr || initialData.brand_name_ar || "بروست الأسد",
    logoUrl: initialData.logoUrl || initialData.logo_url || "/img/icon-512.png",
    marqueeTextAr:
      initialData.marqueeTextAr ||
      initialData.marquee_text_ar ||
      " توصيل سريع وساخن لجميع أنحاء دسوق | اطلب الآن واستمتع بالطعم الأسدي الأصلي",

    marqueeEnabled: String(initialData.marqueeEnabled ?? "true") !== "false",
    marqueeSpeed: String(initialData.marqueeSpeed || "normal"),

    // 1. المكان الأول: بانر الـ VIP (أكبر قطعة بروست في دسوق)
    promoBadgeAr:
      initialData.promoBadgeAr || initialData.promo_badge_ar || "عروض ومميزات بروست الأسد VIP",
    promoTitleAr:
      initialData.promoTitleAr ||
      initialData.promo_title_ar ||
      "أكبر قطعة بروست في دسوق.. قرمشة وتتبيلة ملهاش زي!",
    promoSubtitleAr:
      initialData.promoSubtitleAr ||
      initialData.promo_subtitle_ar ||
      "اطلب دلوقتي من المنيو واستمتع بأقوى عروض التوفير العائلية والفردية، توصيل سريع وسخن لحد باب بيتك في دسوق وجميع القرى المجاورة.",
    promoBtnTextAr:
      initialData.promoBtnTextAr || initialData.promo_btn_text_ar || "اطلب الآن",
    promoBtnLink:
      initialData.promoBtnLink || initialData.promo_btn_link || "/menu",

    // 2. المكان الثاني: سكشن الفرع واللوكيشن وخرائط Google Maps
    locationTitleAr:
      initialData.locationTitleAr || initialData.location_title_ar || "شرفنا في فرع بروست الأسد",
    locationSubtitleAr:
      initialData.locationSubtitleAr ||
      initialData.location_subtitle_ar ||
      "نقدم لك أعلى جودة وأسرع خدمة تيك واي ودليفري في دسوق والمناطق المجاورة.",
    addressAr:
      initialData.addressAr ||
      initialData.address_ar ||
      "دسوق - شارع الجيش - بجوار مستشفي النيل - أمام درويش للأجهزة الكهربائية",
    branchMapsUrl:
      initialData.branchMapsUrl ||
      initialData.branch_maps_url ||
      "https://www.google.com/maps/search/?api=1&query=%D8%A8%D8%B1%D9%88%D8%B3%D8%AA+%D8%A7%D9%84%D8%A3%D8%B3%D8%AF+%D8%AF%D8%B3%D9%88%D9%82",

    // 3. المكان الثالث: بانر الطلب السريع والواتساب (جوعان؟ الأسد مستنيك)
    ctaTitleAr: initialData.ctaTitleAr || initialData.cta_title_ar || "جوعان .. مستنينك في عرين الأسد",
    ctaSubtitleAr:
      initialData.ctaSubtitleAr ||
      initialData.cta_subtitle_ar ||
      "اطلب على واتساب لسرعة التواصل والطلبات، أو كلمنا والفرن يولّع على طول.",
    hotline: initialData.hotline || "0248813666",
    whatsapp: initialData.whatsapp || "201034419424",

    // الفوتر السفلي
    footerAboutAr:
      initialData.footerAboutAr ||
      initialData.footer_about_ar ||
      "مطعم بروست الأسد - يقدم أفضل الوجبات السريعة والبروست المقرمش في دسوق بأعلى جودة وأفضل سعر. جميع الوجبات تُحضر يومياً طازجة 100% بأعلى معايير الجودة.",
    footerCopyrightAr:
      initialData.footerCopyrightAr ||
      initialData.footer_copyright_ar ||
      "© 2026 بروست الأسد . جميع الحقوق محفوظة.",
    footerSloganAr:
      initialData.footerSloganAr ||
      initialData.footer_slogan_ar ||
      "توصيل سريع داخل دسوق • طعم أسدي أصلي",
    promoStripEnabled: initialData.promo_enabled !== undefined ? String(initialData.promo_enabled) !== "false" : true,
    promoStripText: initialData.promo_text_ar || "عرض خاص: اطلب وجبة الأسد العائلية واحصل على لتر كولا هدية مجاناً",
    promoStripBtn: (() => {
      try {
        const p = typeof initialData.promo === "string" ? JSON.parse(initialData.promo) : initialData.promo;
        return p?.btnTextAr || "اطلب العرض الآن";
      } catch {
        return "اطلب العرض الآن";
      }
    })(),
    socialFacebookUrl: initialData.socialFacebookUrl || "",
    socialInstagramUrl: initialData.socialInstagramUrl || "",
    socialTiktokUrl: initialData.socialTiktokUrl || "",
    socialYoutubeUrl: initialData.socialYoutubeUrl || "",
    socialSnapchatUrl: initialData.socialSnapchatUrl || "",
    metaPixelId: String(initialData.metaPixelId || ""),
  });

  const [trustEnabled, setTrustEnabled] = useState(String(initialData.trustEnabled ?? "true") !== "false");
  const [pills, setPills] = useState<TrustPill[]>(() => resolveTrustPills(initialData.trustPills));
  const [cards, setCards] = useState<FeatureCard[]>(() => resolveFeatureCards(initialData.featureCards));
  const [bestIds, setBestIds] = useState<string[]>(() => parseBestIds(initialData.bestItemIds));

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSlideChange = (index: number, field: string, value: any) => {
    setSlides((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSlideImageUpload = async (index: number, file?: File | null) => {
    if (!file) return;
    setUploadingIdx(index);
    setErrorMsg(null);
    try {
      const isPoster = Boolean(slides[index]?.poster);
      const base64 = isPoster ? await compressImage(file, 2000, 0.82) : await compressImage(file);
      handleSlideChange(index, "image", base64);
    } catch {
      setErrorMsg("فشل معالجة وضغط الصورة، يرجى اختيار ملف صالح.");
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleMobileUpload = async (index: number, file?: File | null) => {
    if (!file) return;
    setUploadingIdx(index);
    try {
      handleSlideChange(index, "mobileImage", await compressImage(file, 1100, 0.82));
    } catch {
      setErrorMsg("فشل معالجة صورة الموبايل.");
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleAddPoster = () => {
    setSlides((prev) => [...prev, { id: `poster-${Date.now()}`, poster: true, image: "", title: "بوستر", cta1Link: "/menu" }]);
  };

  const handleAddSlide = () => {
    setSlides((prev) => [
      ...prev,
      {
        id: `slide-${Date.now()}`,
        badge: "عرض خاص",
        title: "عنوان العرض الجديد",
        subtitle: "تفاصيل العرض الترويجي والوجبة هنا.",
        image: "",
        cta1Text: "اطلب الآن",
        cta1Link: "/menu",
        cta2Text: "شوف المنيو",
        cta2Link: "/menu",
      },
    ]);
  };

  const handleDeleteSlide = (index: number) => {
    if (slides.length <= 1) {
      alert("يجب أن يحتوي السلايدر على شريحة واحدة على الأقل.");
      return;
    }
    setSlides((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setErrorMsg(null);

    try {
      const { promoStripEnabled, promoStripText, promoStripBtn, ...rest } = form;
      await savePromoAction({ enabled: promoStripEnabled, textAr: promoStripText, btnTextAr: promoStripBtn });
      const payload = {
        ...rest,
        marquee_text_ar: form.marqueeTextAr,
        marqueeEnabled: form.marqueeEnabled ? "true" : "false",
        heroSlides: slides,
        trustEnabled: trustEnabled ? "true" : "false",
        trustPills: pills.filter((p) => p.text.trim()),
        featureCards: cards.filter((c) => c.title.trim()),
        bestItemIds: bestIds,
      };

      const res = await saveFrontendSettingsAction(payload);
      if (res && res.success) {
        setSaved(true);
        setDirty(false);
        if (props?.refresh) await props.refresh();
        setTimeout(() => setSaved(false), 3000);
      } else {
        setErrorMsg(res?.error || "فشل حفظ التعديلات في قاعدة البيانات.");
      }
    } catch (err: any) {
      setErrorMsg(
        /Server Action/i.test(String(err?.message))
          ? "الموقع اتحدّث بنسخة جديدة. اعمل تحديث للصفحة (Refresh) وبعدين عدّل واحفظ تاني."
          : err?.message || "فشل الاتصال بالسيرفر أثناء الحفظ.",
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs font-semibold text-ink outline-none focus:border-brand-500 transition";

  return (
    <div
      dir="rtl"
      className="space-y-8 pb-24 text-ink"
      onChangeCapture={() => setDirty(true)}
      onInputCapture={() => setDirty(true)}
      onClickCapture={(e) => {
        const b = (e.target as HTMLElement).closest("button");
        if (b && !b.hasAttribute("data-nosave")) setDirty(true);
      }}
    >
      {/* الشريط العلوي وزر الحفظ */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface/60 p-6 md:p-8 backdrop-blur-xl">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <Sliders className="size-5 text-brand-500" />
            إدارة الواجهة والسكاشن الثلاثة الشاملة
          </h2>
          <p className="mt-1 text-xs text-ink-2">
            تحكم في بانر الـ VIP، سكشن الفرع واللوكيشن المدمج، بانر الطلب والواتساب، والسلايدر.
          </p>
        </div>

        <button
          onClick={handleSave}
          data-nosave
          disabled={saving || uploadingIdx !== null}
          className="glow-brand flex items-center gap-2 rounded-2xl bg-brand-500 px-7 py-3 text-sm font-black text-white transition hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer shadow-xl"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : saved ? (
            <Check className="size-4" />
          ) : (
            <Save className="size-4" />
          )}
          <span>{saving ? "جاري الحفظ..." : saved ? "تم حفظ كل التعديلات بنجاح" : "حفظ كل التعديلات الآن"}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs font-bold text-red-400">
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorMsg}</span>
          {/Refresh/.test(errorMsg) && (
            <button data-nosave onClick={() => window.location.reload()} className="ms-auto rounded-full bg-red-500 px-3 py-1 text-white">
              تحديث الآن
            </button>
          )}
        </div>
      )}

      {(dirty || saving || saved) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4">
          <button
            data-nosave
            onClick={handleSave}
            disabled={saving || uploadingIdx !== null}
            className="glow-brand pointer-events-auto flex items-center gap-2 rounded-full bg-brand-500 px-6 py-3 text-sm font-black text-white shadow-2xl transition active:scale-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : <Save className="size-4" />}
            <span>{saving ? "جاري الحفظ..." : saved ? "تم الحفظ" : "حفظ التعديلات"}</span>
          </button>
        </div>
      )}

      {/* أصناف "اختيارات الأسود المفضلة" */}
      <BestPicker
        items={(props?.data?.menuItems ?? props?.data?.items ?? []) as any[]}
        categories={(props?.data?.categories ?? []) as any[]}
        value={bestIds}
        onChange={(ids) => {
          setBestIds(ids);
          setDirty(true);
        }}
      />

      {/* كارت العرض المؤقت */}
      <div className="glass space-y-4 rounded-[2rem] p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <h3 className="text-base font-extrabold">كارت العرض المؤقت (تحت بيانات الفرع)</h3>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={form.promoStripEnabled}
              onChange={(e) => setForm({ ...form, promoStripEnabled: e.target.checked })}
              className="size-4 accent-[#ff6a00]"
            />
            إظهار العرض
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_14rem]">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink-2">نص العرض:</label>
            <input
              value={form.promoStripText}
              onChange={(e) => setForm({ ...form, promoStripText: e.target.value })}
              placeholder="مثال: اطلب وجبة عائلية واحصل على لتر كولا هدية"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink-2">نص الزرار:</label>
            <input
              value={form.promoStripBtn}
              onChange={(e) => setForm({ ...form, promoStripBtn: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* الشريط المتحرك أعلى الصفحة */}
      <div className="glass space-y-4 rounded-[2rem] p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <h3 className="text-base font-extrabold">الشريط المتحرك تحت السلايدر</h3>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={form.marqueeEnabled}
              onChange={(e) => setForm({ ...form, marqueeEnabled: e.target.checked })}
              className="size-4 accent-[#ff6a00]"
            />
            إظهار الشريط
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_12rem]">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink-2">النص (بيتكرر ويتحرك تلقائياً):</label>
            <input
              value={form.marqueeTextAr}
              onChange={(e) => setForm({ ...form, marqueeTextAr: e.target.value })}
              placeholder="مثال: توصيل سريع وساخن لجميع أنحاء دسوق | اطلب الآن"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink-2">السرعة:</label>
            <select
              value={form.marqueeSpeed}
              onChange={(e) => setForm({ ...form, marqueeSpeed: e.target.value })}
              className={inputClass}
            >
              <option value="slow">بطيء</option>
              <option value="normal">عادي</option>
              <option value="fast">سريع</option>
            </select>
          </div>
        </div>
        <p className="text-[11px] text-ink-2">بعد التعديل اضغط "حفظ كل التعديلات" فوق ويظهر على الموقع فوراً.</p>
      </div>

      {/* ========================================================================= */}
      {/* 1. المكان الأول: تعديل بانر العروض والمميزات VIP (أكبر قطعة بروست في دسوق) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-amber-500/40 bg-surface/60 p-6 md:p-8 space-y-4 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <Sparkles className="size-5 text-amber-400" />
          <h3 className="font-extrabold text-base text-amber-400">
            المكان 1: بانر العروض والمميزات VIP (أكبر قطعة بروست في دسوق)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">الشارة العلوية (Badge):</label>
            <input
              value={form.promoBadgeAr}
              onChange={(e) => setForm({ ...form, promoBadgeAr: e.target.value })}
              placeholder="مثال: عروض ومميزات بروست الأسد VIP"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">العنوان الرئيسي للبانر:</label>
            <input
              value={form.promoTitleAr}
              onChange={(e) => setForm({ ...form, promoTitleAr: e.target.value })}
              placeholder="مثال: أكبر قطعة بروست في دسوق.. قرمشة وتتبيلة ملهاش زي!"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-2 font-bold">النص الفرعي والشرح بالبانر:</label>
          <textarea
            rows={2}
            value={form.promoSubtitleAr}
            onChange={(e) => setForm({ ...form, promoSubtitleAr: e.target.value })}
            placeholder="شرح العرض والتوصيل..."
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">نص زر البانر:</label>
            <input
              value={form.promoBtnTextAr}
              onChange={(e) => setForm({ ...form, promoBtnTextAr: e.target.value })}
              placeholder="مثال: اطلب الآن"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">رابط الزر:</label>
            <input
              dir="ltr"
              value={form.promoBtnLink}
              onChange={(e) => setForm({ ...form, promoBtnLink: e.target.value })}
              placeholder="/menu"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. المكان الثاني: تعديل سكشن الفرع واللوكيشن وخرائط Google Maps */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-brand-500/40 bg-surface/60 p-6 md:p-8 space-y-4 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <MapPin className="size-5 text-brand-500" />
          <h3 className="font-extrabold text-base text-brand-400">
            المكان 2: بيانات سكشن الفرع واللوكيشن وخرائط Google Maps
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">عنوان السكشن الرئيسي:</label>
            <input
              value={form.locationTitleAr}
              onChange={(e) => setForm({ ...form, locationTitleAr: e.target.value })}
              placeholder="مثال: شرفنا في فرع بروست الأسد"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">الوصف الترحيبي للفرع:</label>
            <input
              value={form.locationSubtitleAr}
              onChange={(e) => setForm({ ...form, locationSubtitleAr: e.target.value })}
              placeholder="نقدم لك أعلى جودة وأسرع خدمة..."
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-2 font-bold">العنوان التفصيلي للفرع:</label>
          <input
            value={form.addressAr}
            onChange={(e) => setForm({ ...form, addressAr: e.target.value })}
            placeholder="دسوق - شارع الجيش - بجوار مستشفي النيل..."
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="mb-1 block text-xs text-ink-2 font-bold">مواعيد العمل:</p>
            <p className="rounded-xl border border-dashed border-line px-3.5 py-2.5 text-xs font-semibold text-ink-2">بتتظبط من تبويب «المناطق والإعلانات» وبتظهر هنا لوحدها.</p>
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">رابط الفرع على خرائط جوجل (Maps):</label>
            <div className="flex gap-2">
              <input
                dir="ltr"
                value={form.branchMapsUrl}
                onChange={(e) => setForm({ ...form, branchMapsUrl: e.target.value })}
                onBlur={(e) => setForm({ ...form, branchMapsUrl: normalizeMapsUrl(e.target.value) })}
                onPaste={(e) => {
                  e.preventDefault();
                  setForm({ ...form, branchMapsUrl: normalizeMapsUrl(e.clipboardData.getData("text")) });
                }}
                className={inputClass}
              />
              {form.branchMapsUrl && (
                <a
                  href={form.branchMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-xl bg-ink/5 px-3 py-2 text-xs font-bold hover:bg-ink/10 transition shrink-0"
                >
                  <ExternalLink className="size-3.5" />
                  تجربة
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. المكان الثالث: تعديل بانر الطلب السريع والواتساب (جوعان؟ الأسد مستنيك) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-emerald-500/40 bg-surface/60 p-6 md:p-8 space-y-4 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <PhoneCall className="size-5 text-emerald-400" />
          <h3 className="font-extrabold text-base text-emerald-400">
            المكان 3: بيانات بانر الطلب السريع والواتساب (جوعان؟ الأسد مستنيك)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">العنوان التشويقي:</label>
            <input
              value={form.ctaTitleAr}
              onChange={(e) => setForm({ ...form, ctaTitleAr: e.target.value })}
              placeholder="مثال: جوعان؟ الأسد مستنيك."
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold">نص الحث على الطلب:</label>
            <input
              value={form.ctaSubtitleAr}
              onChange={(e) => setForm({ ...form, ctaSubtitleAr: e.target.value })}
              placeholder="اطلب على واتساب في ٣٠ ثانية..."
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold flex items-center gap-1">
              <Phone className="size-3.5 text-brand-400" />
              رقم الخط الساخن للطلبات:
            </label>
            <input
              dir="ltr"
              value={form.hotline}
              onChange={(e) => setForm({ ...form, hotline: e.target.value })}
              placeholder="0248813666"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-2 font-bold flex items-center gap-1">
              <MessageCircle className="size-3.5 text-emerald-400" />
              رقم الواتساب السريع:
            </label>
            <input
              dir="ltr"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="201034419424"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* قسم السلايدر العلوي */}
      <div className="rounded-3xl border border-line bg-surface/60 p-6 md:p-8 space-y-6 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h3 className="text-base font-black flex items-center gap-2 text-ink">
              <ImageIcon className="size-5 text-brand-500" />
              التحكم في شرائح السلايدر العلوي (Hero Slider)
            </h3>
            <p className="text-xs text-ink-2 mt-0.5">
              إضافة وحذف شرائح، تغيير الصورة، العنوان الكبير، النص الفرعي، والزراير.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddSlide}
            className="flex items-center gap-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 px-4 py-2.5 text-xs font-black text-white shadow-lg transition cursor-pointer"
          >
            <Plus className="size-4" />
            <span>إضافة شريحة جديدة</span>
          </button>
          <button
            type="button"
            onClick={handleAddPoster}
            className="flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-xs font-black text-bg shadow-lg transition cursor-pointer"
          >
            <Plus className="size-4" />
            <span>إضافة بوستر كامل</span>
          </button>
        </div>

        <div className="space-y-6">
          {slides.map((slide, idx) => (
            <div
              key={slide.id || idx}
              className="rounded-2xl border border-line bg-bg/80 p-5 space-y-4 shadow-lg"
            >
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-xs font-black text-amber-400">الشريحة رقم #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteSlide(idx)}
                  className="flex items-center gap-1 text-[11px] font-bold text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>حذف الشريحة</span>
                </button>
              </div>

              <label className="flex items-center gap-2 text-[11px] font-extrabold">
                <input type="checkbox" checked={Boolean(slide.poster)} onChange={(e) => handleSlideChange(idx, "poster", e.target.checked)} className="size-4 accent-orange-500" />
                بوستر كامل (الصورة بس، من غير نص أو أزرار فوقها)
              </label>
              {slide.poster && (
                <div className="rounded-xl bg-brand-500/10 p-3 text-[11px] font-bold leading-6 text-ink-2">
                  صورة الكمبيوتر: 1980×900 بكسل (عرضية). صورة الموبايل: 1080×1285 بكسل (طولية تقريباً 4:5). ارفع الاتنين عشان كل جهاز يشوف تصميم مظبوط.
                  <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-xl bg-ink/5 px-3 py-2 text-[11px] font-bold hover:bg-ink/10">
                    <Upload className="size-3.5 text-brand-500" />
                    <span>{slide.mobileImage ? "تغيير صورة الموبايل ✓" : "رفع صورة الموبايل"}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleMobileUpload(idx, e.target.files?.[0])} />
                  </label>
                </div>
              )}
              <div className="rounded-xl border border-line bg-surface/50 p-3">
                <label className="mb-1.5 block text-[11px] font-bold text-ink-2">لما العميل يضغط على الشريحة تودّيه على:</label>
                <select
                  value={linkOptions.some((o) => o.value === (slide.cta1Link || "/menu")) ? slide.cta1Link || "/menu" : "__custom"}
                  onChange={(e) => handleSlideChange(idx, "cta1Link", e.target.value === "__custom" ? "/" : e.target.value)}
                  className={inputClass}
                >
                  {linkOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                  <option value="__custom">رابط مخصص…</option>
                </select>
                {!linkOptions.some((o) => o.value === (slide.cta1Link || "/menu")) && (
                  <input
                    type="text"
                    dir="ltr"
                    value={slide.cta1Link || ""}
                    onChange={(e) => handleSlideChange(idx, "cta1Link", e.target.value)}
                    placeholder="/menu أو /best"
                    className={`${inputClass} mt-2`}
                  />
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-ink-2">صورة العرض:</label>
                  <div className="relative h-32 w-full rounded-xl overflow-hidden border border-line bg-black/60 flex items-center justify-center">
                    {slide.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slide.image} alt={slide.title} className="size-full object-cover" />
                    ) : (
                      <span className="text-xs text-ink-2/70">لا توجد صورة</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={slide.image || ""}
                      onChange={(e) => handleSlideChange(idx, "image", e.target.value)}
                      placeholder="رابط مباشر"
                      className={inputClass}
                    />
                    <label className="flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-ink/5 px-3 py-2 text-[11px] font-bold hover:bg-ink/10 transition">
                      {uploadingIdx === idx ? (
                        <Loader2 className="size-3.5 animate-spin text-brand-500" />
                      ) : (
                        <Upload className="size-3.5 text-brand-500" />
                      )}
                      <span>{uploadingIdx === idx ? "جاري..." : "رفع"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingIdx !== null}
                        className="hidden"
                        onChange={(e) => handleSlideImageUpload(idx, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>

                <div className={`md:col-span-2 space-y-3 ${slide.poster ? "hidden" : ""}`}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-ink-2 mb-1">شارة العرض (Badge):</label>
                      <input
                        type="text"
                        value={slide.badge || ""}
                        onChange={(e) => handleSlideChange(idx, "badge", e.target.value)}
                        placeholder="إصدار النار"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-ink-2 mb-1">العنوان الرئيسي الكبير:</label>
                      <input
                        type="text"
                        value={slide.title || ""}
                        onChange={(e) => handleSlideChange(idx, "title", e.target.value)}
                        placeholder="الحار اللي يولّع"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-ink-2 mb-1">النص الصغير والشرح:</label>
                    <textarea
                      rows={2}
                      value={slide.subtitle || ""}
                      onChange={(e) => handleSlideChange(idx, "subtitle", e.target.value)}
                      placeholder="وصف الوجبة..."
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-ink-2 mb-1">نص الزر الأساسي (CTA 1):</label>
                      <input
                        type="text"
                        value={slide.cta1Text || ""}
                        onChange={(e) => handleSlideChange(idx, "cta1Text", e.target.value)}
                        placeholder="تحدي النار"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-ink-2 mb-1">نص الزر الثانوي (CTA 2):</label>
                      <input
                        type="text"
                        value={slide.cta2Text || ""}
                        onChange={(e) => handleSlideChange(idx, "cta2Text", e.target.value)}
                        placeholder="شوف المنيو"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* قسم الشعار وهوية المتجر */}
      <div className="rounded-3xl border border-line bg-surface/60 p-6 md:p-8 space-y-4 backdrop-blur-xl">
        <h3 className="flex items-center gap-2 font-extrabold text-base border-b border-line pb-3">
          <Building2 className="size-4 text-brand-500" />
          شعار المتجر وهوية البراند
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-3 md:col-span-2">
            <label className="block text-xs text-ink-2">شعار المطعم (Logo) - ارفع ملف أو ضع رابط:</label>
            <div className="flex gap-2">
              <input
                dir="ltr"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                className={inputClass}
              />
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-ink/5 px-4 py-2 text-xs font-bold hover:bg-ink/10 transition">
                <Upload className="size-4 text-brand-500" />
                <span>رفع لوجو</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const b64 = await compressImage(f, 400, 0.7);
                      setForm({ ...form, logoUrl: b64 });
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-3 rounded-2xl border border-line bg-bg">
            <span className="text-[10px] text-ink-2/70 mb-2">معاينة الشعار</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.logoUrl} alt="Logo" className="size-20 rounded-2xl object-cover ring-2 ring-brand-500/50" />
          </div>
        </div>
      </div>

      {/* بيانات ونصوص الفوتر (الجزء السفلي خالص) */}
      <div className="rounded-3xl border border-line bg-surface/60 p-6 md:p-8 space-y-4 backdrop-blur-xl">
        <h3 className="flex items-center gap-2 font-extrabold text-base border-b border-line pb-3">
          <FileText className="size-4 text-brand-500" />
          بيانات ونصوص الفوتر (الجزء السفلي خالص)
        </h3>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-ink-2">نبذة تعريف المطعم في الفوتر:</label>
            <textarea
              rows={3}
              value={form.footerAboutAr}
              onChange={(e) => setForm({ ...form, footerAboutAr: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-ink-2">نص حقوق الملكية (Copyright):</label>
              <input
                value={form.footerCopyrightAr}
                onChange={(e) => setForm({ ...form, footerCopyrightAr: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-2">الشعار الترويجي في الأسفل:</label>
              <input
                value={form.footerSloganAr}
                onChange={(e) => setForm({ ...form, footerSloganAr: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-line p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold">مميزات بروست الأسد (أسفل الصفحة الرئيسية)</h4>
                <p className="text-[11px] text-ink-2">الكروت (مكونات طازجة، تتبيلة سرية…) والشرايط الصغيرة (وقت التوصيل، التقييم…).</p>
              </div>
              <label className="flex shrink-0 items-center gap-2 text-xs font-bold">
                <input type="checkbox" checked={trustEnabled} onChange={(e) => setTrustEnabled(e.target.checked)} />
                إظهار
              </label>
            </div>

            <p className="mb-2 text-xs font-bold text-ink-2">الكروت</p>
            <div className="space-y-2">
              {cards.map((c, i) => (
                <div key={i} className="grid grid-cols-[6.5rem_1fr_1fr_auto] gap-2">
                  <select value={c.icon} onChange={(e) => setCards(cards.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))} className={inputClass}>
                    {TRUST_ICONS.map((ic) => (
                      <option key={ic} value={ic}>{TRUST_ICON_AR[ic]}</option>
                    ))}
                  </select>
                  <input placeholder="العنوان" value={c.title} onChange={(e) => setCards(cards.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className={inputClass} />
                  <input placeholder="سطر صغير" value={c.sub} onChange={(e) => setCards(cards.map((x, j) => (j === i ? { ...x, sub: e.target.value } : x)))} className={inputClass} />
                  <button type="button" onClick={() => setCards(cards.filter((_, j) => j !== i))} className="rounded-xl px-3 text-xs font-bold text-red-500 hover:bg-red-500/10">حذف</button>
                </div>
              ))}
              {cards.length < 8 && (
                <button type="button" onClick={() => setCards([...cards, { icon: "star", title: "", sub: "" }])} className="text-xs font-extrabold text-brand-600">+ إضافة كارت</button>
              )}
            </div>

            <p className="mb-2 mt-4 text-xs font-bold text-ink-2">الشرايط الصغيرة</p>
            <div className="space-y-2">
              {pills.map((p, i) => (
                <div key={i} className="grid grid-cols-[6.5rem_1fr_auto] gap-2">
                  <select value={p.icon} onChange={(e) => setPills(pills.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))} className={inputClass}>
                    {TRUST_ICONS.map((ic) => (
                      <option key={ic} value={ic}>{TRUST_ICON_AR[ic]}</option>
                    ))}
                  </select>
                  <input placeholder="النص" value={p.text} onChange={(e) => setPills(pills.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} className={inputClass} />
                  <button type="button" onClick={() => setPills(pills.filter((_, j) => j !== i))} className="rounded-xl px-3 text-xs font-bold text-red-500 hover:bg-red-500/10">حذف</button>
                </div>
              ))}
              {pills.length < 6 && (
                <button type="button" onClick={() => setPills([...pills, { icon: "star", text: "" }])} className="text-xs font-extrabold text-brand-600">+ إضافة شريط</button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-line p-4">
            <h4 className="mb-1 text-sm font-extrabold">روابط السوشيال ميديا (بتظهر في أسفل الموقع)</h4>
            <p className="mb-3 text-[11px] text-ink-2">الصق رابط الصفحة كامل يبدأ بـ https://، وأي منصة تسيبها فاضية مش هتظهر.</p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {SOCIALS.map((x) => (
                <label key={x.key} className="block">
                  <span className="mb-1 flex items-center gap-1.5 text-xs text-ink-2">
                    <SocialIcon id={x.id} className="size-3.5 text-brand-600" />
                    {x.label}
                  </span>
                  <input
                    dir="ltr"
                    placeholder="https://..."
                    value={(form as any)[x.key]}
                    onChange={(e) => setForm({ ...form, [x.key]: e.target.value })}
                    className={inputClass}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line p-4">
            <h4 className="mb-1 text-sm font-extrabold">قياس إعلانات فيسبوك وانستجرام (Meta Pixel)</h4>
            <p className="mb-3 text-[11px] leading-relaxed text-ink-2">
              حط رقم الـ Pixel (أو الـ Dataset ID) من «مدير الأحداث» في ميتا. بعدها كل إعلان هيبان جنبه عدد الطلبات وقيمتها. سيبه فاضي لو مش عايزه، ومفيش حاجة هتتحمّل.
            </p>
            <input
              dir="ltr"
              inputMode="numeric"
              placeholder="مثال: 123456789012345"
              value={form.metaPixelId}
              onChange={(e) => setForm({ ...form, metaPixelId: latinDigits(e.target.value).replace(/\D/g, "").slice(0, 20) })}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
