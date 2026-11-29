"use client";

import { useEffect, useState } from "react";

/** Target spots (in % of the logo box) that fall inside the lion silhouette. */
const SPOTS: [number, number][] = [
  [66.6, 47.3], [37.2, 25.6], [15.1, 86.7], [26.9, 12.3], [54.3, 18.4], [89, 52.3],
  [33.1, 80.5], [75.9, 71.7], [43, 61.6], [52.6, 37], [74.4, 18], [18.5, 60.2],
  [83.9, 84.7], [40.8, 12], [90.5, 23.6], [59.5, 76.1], [36.7, 45.5], [69.5, 90],
];
const KINDS = ["chk", "simba", "chk", "hot-scar", "chk", "chicken-king", "mega-bites"];
const TOTAL_MS = 2500;

/**
 * Opening animation: an outlined lion logo is filled by falling broast pieces and
 * sandwiches, then flips into the solid logo. Pure CSS (server-rendered so it shows
 * on first paint), shown once per browser session, ~2.4s.
 */
export default function IntroLoader() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem("intro-seen", "1");
    } catch {}
    const t = setTimeout(() => setGone(true), TOTAL_MS);
    return () => clearTimeout(t);
  }, []);

  if (gone) return null;
  return (
    <div id="intro" aria-hidden="true">
      <div className="intro-stage">
        <div className="intro-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="intro-outline" src="/img/loader/lion-outline.webp" alt="" width={305} height={320} fetchPriority="high" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="intro-fill" src="/img/loader/lion-fill.webp" alt="" width={305} height={320} />
          {SPOTS.map(([x, y], i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              className="intro-bit"
              src={`/img/loader/${KINDS[i % KINDS.length]}.webp`}
              alt=""
              width={110}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                ["--d" as string]: `${i * 45}ms`,
                ["--r" as string]: `${((i * 53) % 70) - 35}deg`,
                ["--r0" as string]: `${((i * 97) % 240) - 120}deg`,
              }}
            />
          ))}
        </div>
        <div className="intro-word">بروست الأسد</div>
      </div>
    </div>
  );
}
