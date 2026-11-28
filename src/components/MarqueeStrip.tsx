"use client";

import { stripEmoji } from "@/lib/text";

const SPEED_SECONDS: Record<string, number> = { slow: 70, normal: 45, fast: 26 };

export default function MarqueeStrip({
  marqueeAr,
  text,
  speed = "normal",
}: {
  marqueeAr?: string;
  text?: string;
  speed?: string;
  [key: string]: any;
}) {
  const displayText = stripEmoji(
    marqueeAr || text || "توصيل سريع وساخن لجميع أنحاء دسوق | اطلب الآن واستمتع بالطعم الأسدي الأصلي",
  );
  const seconds = SPEED_SECONDS[speed] ?? SPEED_SECONDS.normal;

  return (
    <div className="mt-3 md:mt-5" dir="rtl" aria-label={displayText}>
      {/* no frame: the text simply drifts across and fades out at both edges */}
      <div
        className="mx-auto max-w-6xl overflow-hidden py-2"
        style={{
          maskImage: "linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%)",
        }}
      >
        <div className="marquee-track whitespace-nowrap" dir="ltr" style={{ animationDuration: `${seconds}s` }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} dir="rtl" className="flex shrink-0 items-center gap-6 pe-6 text-sm font-bold text-brand-700 md:text-base dark:text-brand-300">
              <span>{displayText}</span>
              <span className="size-1.5 rounded-full bg-brand-500/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
