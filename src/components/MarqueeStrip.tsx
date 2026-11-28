"use client";

import { stripEmoji } from "@/lib/text";

export default function MarqueeStrip({
  marqueeAr,
  text,
}: {
  marqueeAr?: string;
  text?: string;
  [key: string]: any;
}) {
  const displayText = stripEmoji(
    marqueeAr || text || "توصيل سريع وساخن لجميع أنحاء دسوق | اطلب الآن واستمتع بالطعم الأسدي الأصلي",
  );

  return (
    <div className="mx-3 mt-4 md:mx-6" dir="rtl">
      <div className="glass mx-auto max-w-6xl overflow-hidden rounded-full py-2.5">
        <div className="marquee-track whitespace-nowrap" dir="ltr">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} dir="rtl" className="flex shrink-0 items-center gap-6 pe-6 text-xs font-semibold text-brand-700 md:text-sm dark:text-brand-300">
              <span>{displayText}</span>
              <span className="size-1.5 rounded-full bg-brand-500/60" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
