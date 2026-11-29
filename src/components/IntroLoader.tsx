"use client";

import { useEffect, useState } from "react";

const TOTAL_MS = 2700;

/** Side-view running lion (SVG). Legs/tail are animated with CSS; everything is orange to match the brand. */
function RunningLion() {
  const leg = (x: number, cls: string) => (
    <g className={`intro-leg ${cls}`} style={{ transformOrigin: `${x}px 70px` }}>
      <path d={`M${x} 70 L${x} 98`} stroke="#E85D00" strokeWidth="10" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 200 120" className="intro-lion-svg" aria-hidden="true">
      <g className="intro-bob">
        <g className="intro-tail" style={{ transformOrigin: "62px 56px" }}>
          <path d="M62 56 C40 52 34 34 22 30" stroke="#FF6B00" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="21" cy="29" r="7" fill="#B94A00" />
        </g>
        {leg(72, "l1")}
        {leg(84, "l2")}
        <ellipse cx="102" cy="60" rx="44" ry="20" fill="#FF6B00" />
        {leg(122, "l2")}
        {leg(134, "l1")}
        <circle cx="146" cy="46" r="25" fill="#B94A00" />
        <circle cx="150" cy="48" r="17" fill="#FF8A1F" />
        <path d="M138 28 l5 10 l-12 -2 z M156 26 l7 10 l-13 0 z" fill="#B94A00" />
        <ellipse cx="164" cy="53" rx="9" ry="7" fill="#FFD9B0" />
        <circle cx="169" cy="50" r="2.4" fill="#2a1200" />
        <circle cx="154" cy="43" r="2.2" fill="#2a1200" />
      </g>
    </svg>
  );
}

/**
 * Opening animation: a little lion runs in from the side, stops in the middle and
 * flips around into the brand logo. Pure CSS (server-rendered so it shows on first paint),
 * shown once per browser session, ~2.6s.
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
        <div className="intro-ring" />
        <div className="intro-run">
          <div className="intro-card">
            <div className="intro-face intro-front">
              <RunningLion />
            </div>
            <div className="intro-face intro-back">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/loader/lion-fill.webp" alt="" width={305} height={320} fetchPriority="high" />
            </div>
          </div>
        </div>
        <div className="intro-word">بروست الأسد</div>
      </div>
    </div>
  );
}
