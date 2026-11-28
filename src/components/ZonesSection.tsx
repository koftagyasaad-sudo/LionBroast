"use client";

import { useState } from "react";
import { Bike, ChevronDown, Clock, MapPin, ShieldCheck } from "lucide-react";
import SectionHead from "@/components/SectionHead";
import Reveal from "@/components/motion/Reveal";
import { stripEmoji } from "@/lib/text";

interface ZonesSectionProps {
  zones?: any[];
  deliveryZones?: any[];
  settings?: any;
}

export default function ZonesSection({ zones, deliveryZones, settings }: ZonesSectionProps) {
  const rawList =
    (zones && zones.length > 0 ? zones : null) ||
    (deliveryZones && deliveryZones.length > 0 ? deliveryZones : null) ||
    (settings?.delivery_zones && Array.isArray(settings.delivery_zones) ? settings.delivery_zones : null);

  const defaultZones = [
    { nameAr: "وسط البلد - شارع الجيش والميدان", deliveryFee: 10, estimatedMinutes: "20-30 دقيقة" },
    { nameAr: "محيط مستشفى النيل ودرويش", deliveryFee: 10, estimatedMinutes: "20-30 دقيقة" },
    { nameAr: "شارع الشركات والكورنيش", deliveryFee: 15, estimatedMinutes: "25-35 دقيقة" },
    { nameAr: "طريق فوة والقرى المجاورة", deliveryFee: 25, estimatedMinutes: "35-45 دقيقة" },
  ];

  const list = rawList && rawList.length > 0 ? rawList : defaultZones;
  const [open, setOpen] = useState(false);
  // collapsed: only the first row (1 card on phones, 2 on tablets, 4 on desktop)
  const hiddenWhenClosed = (idx: number) => (open ? "" : idx === 0 ? "" : idx === 1 ? "hidden sm:block" : idx < 4 ? "hidden lg:block" : "hidden");

  return (
    <section id="zones" className="px-3 py-12 md:px-6" dir="rtl">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <SectionHead
            icon={<Bike className="size-3.5" strokeWidth={2} />}
            kicker="خدمة الدليفري السريع في دسوق"
            title="مناطق وأسعار التوصيل"
            sub="نوصلك طلبك ساخن ومقرمش لأي مكان في دسوق والمناطق والقرى المجاورة في أسرع وقت."
          />
          <span className="glass inline-flex w-fit items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-brand-700 dark:text-brand-300">
            <Clock className="size-4" strokeWidth={1.9} />
            توصيل من 10 صباحاً حتى 4 فجراً
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((z: any, idx: number) => {
            const fee = Number(z.deliveryFee || z.fee || 0);
            const name = stripEmoji(z.nameAr || z.name || "منطقة دسوق");
            const time = stripEmoji(z.estimatedMinutes || z.time || "25-35 دقيقة");

            return (
              <Reveal key={z.id ?? idx} delay={Math.min(idx, 8) * 0.06} className={hiddenWhenClosed(idx)}>
                <div className="glass card-lift group flex h-full flex-col justify-between rounded-[1.75rem] p-5">
                  <div className="space-y-3">
                    <span className="icon-tile transition group-hover:scale-110">
                      <MapPin className="size-[18px]" strokeWidth={1.75} />
                    </span>
                    <h3 className="text-sm font-extrabold leading-snug">{name}</h3>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                      <Clock className="size-3.5 text-brand-600" strokeWidth={1.9} />
                      {time}
                    </span>
                    <span className="flex items-baseline gap-1">
                      <span className="text-lg font-extrabold text-brand-600">{fee}</span>
                      <span className="text-[10px] font-semibold text-ink-2">ج.م</span>
                    </span>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {list.length > 1 && (
          <div className="flex justify-center">
            <button onClick={() => setOpen((v) => !v)} className="btn btn-glass btn-md">
              {open ? "عرض أقل" : `عرض المزيد (${list.length} منطقة)`}
              <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} strokeWidth={2} />
            </button>
          </div>
        )}

        <Reveal>
          <div className="glass flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-full px-6 py-4 text-center text-xs font-semibold text-ink-2">
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-600" strokeWidth={1.9} />
              تغليف حراري للحفاظ على قرمشة وسخونة البروست
            </span>
            <span>
              للطلب الفوري:{" "}
              <strong className="font-extrabold text-brand-700 dark:text-brand-300" dir="ltr">
                {settings?.hotline || "0248813666"}
              </strong>
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
