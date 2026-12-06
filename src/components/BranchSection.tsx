"use client";

import { MapPin, Clock, Phone, ExternalLink } from "lucide-react";
import { normalizeMapsUrl } from "@/lib/utils";

export default function BranchSection({ frontend }: { frontend?: any }) {
  const branchName = frontend?.brandNameAr || "بروست الأسد - دسوق";
  const address = frontend?.addressAr || "دسوق - شارع الجيش - بجوار مستشفي النيل - أمام درويش للأجهزة الكهربائية";
  const hours = frontend?.workingHoursAr || "يومياً من 10 صباحا حتى 4 فجرا";
  const phone = frontend?.hotline || "0248813666";
  const mapsUrl = normalizeMapsUrl(frontend?.branchMapsUrl || frontend?.branch_maps_url) || "https://www.google.com/maps/search/?api=1&query=%D8%A8%D8%B1%D9%88%D8%B3%D8%AA+%D8%A7%D9%84%D8%A3%D8%B3%D8%AF+%D8%AF%D8%B3%D9%88%D9%82";

  return (
    <section id="contact" className="py-20 bg-bg text-ink" dir="rtl">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-5xl font-black">شرفنا في فرع بروست الأسد </h2>
          <p className="mt-3 text-ink-2 text-sm">نقدم لك أعلى جودة وأسرع خدمة تيك واي ودليفري في دسوق والمناطق المجاورة.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* كارت الفرع المباشر مع رابط Google Maps */}
          <div className="rounded-3xl border border-line bg-surface p-8 flex flex-col justify-between backdrop-blur-xl">
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="grid size-14 place-items-center rounded-2xl bg-brand-500/15 text-brand-500 ring-2 ring-brand-500/30">
                  <MapPin className="size-7" />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold">{branchName}</h3>
                  <p className="text-sm text-ink-2 mt-1">{address}</p>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-brand-500/10 hover:bg-brand-500 hover:text-white px-6 py-4 text-base font-extrabold text-white transition duration-300 shadow-lg border border-line"
              >
                <ExternalLink className="size-5" />
                <span>عرض الاتجاهات على Google Maps</span>
              </a>
            </div>
          </div>

          {/* تفاصيل ساعات العمل والدليفري */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-line bg-surface p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Clock className="size-6 text-brand-600" />
                <div>
                  <div className="text-xs text-ink-2 font-bold">مواعيد العمل</div>
                  <div className="text-base font-extrabold mt-0.5">{hours}</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Phone className="size-6 text-emerald-400" />
                <div>
                  <div className="text-xs text-ink-2 font-bold">رقم الدليفري والطلبات</div>
                  <div className="text-base font-extrabold mt-0.5">{phone}</div>
                </div>
              </div>
            </div>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-cheese-400 hover:bg-cheese-500 text-carbon-950 font-black py-4 px-6 text-base transition shadow-lg"
            >
              <span>افتح الموقع على خرائط جوجل </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
