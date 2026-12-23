"use client";

import { useState } from "react";
import { Bike, ChevronDown, Clock, MapPin, MessageCircle, Search } from "lucide-react";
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
  const COLLAPSED = 2;
  const [open, setOpen] = useState(expanded);
  const [q, setQ] = useState("");
  const [other, setOther] = useState("");
  const wa = String(settings?.whatsapp || "") || WHATSAPP_NUMBER;

  const rows = list.map((z: any, idx: number) => {
    const fee = Number(z.deliveryFee || z.fee || 0);
    const name = stripEmoji(z.nameAr || z.name || "منطقة دسوق");
    const time = typeof z.estimatedMinutes === "number" ? `${z.estimatedMinutes} دقيقة` : stripEmoji(z.estimatedMinutes || z.time || "25-35 دقيقة");
    return { key: z.id ?? idx, fee, name, time, first: idx === 0 };
  });
  const minFee = rows.reduce((m, r) => (r.fee > 0 && r.fee < m ? r.fee : m), Infinity);
  const needle = q.trim();
  const matches = needle ? rows.filter((r) => r.name.includes(needle)) : rows;
  const shown = needle || open ? matches : matches.slice(0, COLLAPSED);

  return (
    <section id="zones" className="px-3 py-12 md:px-6" dir="rtl">
      <div className="mx-auto max-w-6xl space-y-6">
        <SectionHead
          icon={<Bike className="size-3.5" strokeWidth={2} />}
          kicker="خدمة الدليفري السريع في دسوق"
          title="مناطق وأسعار التوصيل"
          sub="نوصلك طلبك ساخن ومقرمش لأي مكان في دسوق والمناطق والقرى المجاورة في أسرع وقت."
        />

        {/* ثلاث معلومات سريعة في صف واحد */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { Icon: Clock, label: "مواعيد التوصيل", value: String(settings?.workingHoursShort || "10 صباحاً حتى 3 فجراً") },
            { Icon: Bike, label: "يبدأ التوصيل من", value: Number.isFinite(minFee) ? `${minFee} ج.م` : "—" },
            { Icon: MapPin, label: "عدد المناطق", value: `${rows.length} منطقة` },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="glass flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-center sm:flex-row sm:justify-center sm:gap-3 sm:text-start">
              <span className="icon-tile !size-9 shrink-0">
                <Icon className="size-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] font-semibold text-ink-2 sm:text-[11px]">{label}</div>
                <div className="text-[11px] font-extrabold text-brand-700 sm:text-sm dark:text-brand-300">{value}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="glass-strong space-y-4 rounded-[1.75rem] p-4 md:p-6">
          {open && rows.length > COLLAPSED && (
            <div className="relative">
              <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                maxLength={40}
                placeholder="ابحث عن منطقتك"
                className="w-full rounded-2xl border border-line bg-surface/80 py-3 pe-4 ps-11 text-sm font-semibold outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
              />
            </div>
          )}

          {shown.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm font-bold text-ink-2">
              المنطقة دي مش في القائمة. اكتب اسمها في الخانة اللي تحت وهنرد عليك بالسعر.
            </div>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {shown.map((r) => (
                <li
                  key={r.key}
                  className={`flex items-center gap-3 rounded-2xl border p-3 ${r.first && !needle ? "border-brand-400/60 bg-brand-500/10" : "border-line bg-surface/60"}`}
                >
                  <span className="icon-tile !size-10 shrink-0">
                    <MapPin className="size-4" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-extrabold">{r.name}</span>
                      {r.first && !needle && (
                        <span className="shrink-0 rounded-full bg-brand-500 px-2 py-0.5 text-[9px] font-black text-white">الأقرب</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-ink-2">
                      <Clock className="size-3 text-brand-600" strokeWidth={1.9} />
                      {r.time}
                    </div>
                  </div>
                  <div className="shrink-0 rounded-xl bg-brand-500/10 px-3 py-1.5 text-center leading-none ring-1 ring-brand-500/20">
                    <span className="text-lg font-extrabold text-brand-600 tabular-nums">{r.fee}</span>
                    <span className="ms-1 text-[10px] font-bold text-ink-2">ج.م</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {rows.length > COLLAPSED && (
            <button
              type="button"
              onClick={() => {
                setOpen((v) => !v);
                setQ("");
              }}
              aria-expanded={open}
              className="btn btn-md btn-glass w-full text-brand-700 dark:text-brand-300"
            >
              {open ? "إظهار أقل" : `إظهار المزيد (${rows.length - COLLAPSED})`}
              <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} strokeWidth={2} />
            </button>
          )}
        </div>

        <Reveal>
          <div className="glass flex flex-col gap-4 rounded-[1.75rem] p-5 md:flex-row md:items-center md:justify-between md:p-6">
            <div className="md:max-w-xs">
              <p className="text-sm font-extrabold">منطقتك مش موجودة؟</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-2">اكتب اسم منطقتك وابعتها لينا على واتساب، وهنرد عليك بسعر التوصيل.</p>
            </div>
            <div className="flex flex-1 flex-col gap-2 sm:flex-row md:max-w-xl">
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
                className="btn btn-primary btn-md shrink-0"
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
