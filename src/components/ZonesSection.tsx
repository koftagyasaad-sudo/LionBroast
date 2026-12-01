"use client";

import { useState } from "react";
import { Bike, ChevronDown, Clock, MapPin, MessageCircle } from "lucide-react";
import SectionHead from "@/components/SectionHead";
import Reveal from "@/components/motion/Reveal";
import { stripEmoji } from "@/lib/text";
import { pinDessouk } from "@/lib/zones-list";
import { waLink } from "@/lib/utils";
import { WHATSAPP_NUMBER } from "@/lib/constants";

interface ZonesSectionProps {
  zones?: any[];
  deliveryZones?: any[];
  settings?: any;
  expanded?: boolean;
}

export default function ZonesSection({ zones, deliveryZones, settings, expanded = false }: ZonesSectionProps) {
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

  const list = pinDessouk(rawList && rawList.length > 0 ? rawList : defaultZones);
  const [open, setOpen] = useState(expanded);
  const [other, setOther] = useState("");
  const wa = String(settings?.whatsapp || "") || WHATSAPP_NUMBER;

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

        <div className="glass-strong mx-auto max-w-2xl overflow-hidden rounded-[1.75rem]">
          {list.map((z: any, idx: number) => {
            const fee = Number(z.deliveryFee || z.fee || 0);
            const name = stripEmoji(z.nameAr || z.name || "منطقة دسوق");
            const time = stripEmoji(z.estimatedMinutes || z.time || "25-35 دقيقة");
            const typeof_time = typeof z.estimatedMinutes === "number" ? `${z.estimatedMinutes} دقيقة` : time;
            if (!open && idx > 0) return null;
            return (
              <div
                key={z.id ?? idx}
                onClick={idx === 0 && list.length > 1 ? () => setOpen((v) => !v) : undefined}
                className={`flex items-center gap-3 px-4 py-3.5 text-sm ${idx > 0 ? "border-t border-line" : ""} ${idx === 0 ? "bg-brand-500/8" : ""} ${idx === 0 && list.length > 1 ? "cursor-pointer select-none" : ""}`}
              >
                <span className="icon-tile !size-9 shrink-0">
                  <MapPin className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-extrabold">{name}</div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-ink-2">
                    <Clock className="size-3 text-brand-600" strokeWidth={1.9} />
                    {typeof_time}
                  </div>
                </div>
                <span className="flex items-baseline gap-1">
                  <span className="text-lg font-extrabold text-brand-600">{fee}</span>
                  <span className="text-[10px] font-semibold text-ink-2">ج.م</span>
                </span>
              </div>
            );
          })}
          {list.length > 1 && (
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex w-full items-center justify-center gap-1.5 border-t border-line bg-surface/60 px-4 py-3 text-xs font-extrabold text-brand-700 transition hover:bg-brand-500/10"
            >
              {open ? "إخفاء باقي المناطق" : `باقي المناطق (${list.length - 1})`}
              <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} strokeWidth={2} />
            </button>
          )}
        </div>

        <Reveal>
          <div className="glass mx-auto max-w-2xl space-y-3 rounded-[1.75rem] p-5">
            <p className="text-sm font-extrabold">منطقتك مش موجودة؟</p>
            <p className="text-xs text-ink-2">اكتب اسم منطقتك وابعتها لينا على واتساب، وهنرد عليك بسعر التوصيل.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={other}
                onChange={(e) => setOther(e.target.value)}
                maxLength={80}
                placeholder="اسم منطقتك"
                className="min-w-0 flex-1 rounded-2xl border border-line bg-surface/80 px-4 py-3 text-sm font-semibold outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
              />
              <a
                href={waLink(wa, `مرحباً بروست الأسد، منطقتي مش في قائمة التوصيل: ${other.trim() || "(اكتب منطقتك)"}\nممكن تعرفوني سعر التوصيل؟`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-md"
              >
                <MessageCircle className="size-4" strokeWidth={1.9} />
                ابعت على واتساب
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
