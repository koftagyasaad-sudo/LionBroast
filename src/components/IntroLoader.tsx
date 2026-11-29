"use client";

import { useEffect, useState } from "react";

const TOTAL_MS = 2800;
const WORD = "بروست الأسد";

/** Side-view running lion (SVG) with articulated legs, tail and a flowing mane. */
function RunningLion() {
  return (
    <svg viewBox="0 0 240 140" className="intro-lion-svg" aria-hidden="true">
      <g className="intro-bob">
        <g className="intro-tail" style={{ transformOrigin: "58px 60px" }}>
          <path d="M58 60 C36 58 28 40 14 36" stroke="#E86400" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M14 36 c-8 -6 -6 -16 2 -17 c8 2 10 12 -2 17z" fill="#7A3300" />
        </g>
        <g className="intro-up a" style={{ transformOrigin: "70px 76px", animationDelay: "0s" }}>
          <path d="M70 76 L70 98" stroke="#C25200" strokeWidth="10" strokeLinecap="round" />
          <g className="intro-low a" style={{ transformOrigin: "70px 98px", animationDelay: "0s" }}>
            <path d="M70 98 L70 120" stroke="#C25200" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="73" cy="122" rx="7" ry="4" fill="#9A3F00" />
          </g>
        </g>
        <g className="intro-up b" style={{ transformOrigin: "88px 78px", animationDelay: "-.11s" }}>
          <path d="M88 78 L88 100" stroke="#C25200" strokeWidth="10" strokeLinecap="round" />
          <g className="intro-low b" style={{ transformOrigin: "88px 100px", animationDelay: "-.11s" }}>
            <path d="M88 100 L88 122" stroke="#C25200" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="91" cy="124" rx="7" ry="4" fill="#9A3F00" />
          </g>
        </g>
        <g className="intro-up b" style={{ transformOrigin: "146px 78px", animationDelay: "-.11s" }}>
          <path d="M146 78 L146 100" stroke="#C25200" strokeWidth="10" strokeLinecap="round" />
          <g className="intro-low b" style={{ transformOrigin: "146px 100px", animationDelay: "-.11s" }}>
            <path d="M146 100 L146 122" stroke="#C25200" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="149" cy="124" rx="7" ry="4" fill="#9A3F00" />
          </g>
        </g>
        <g className="intro-up a" style={{ transformOrigin: "160px 76px", animationDelay: "0s" }}>
          <path d="M160 76 L160 98" stroke="#C25200" strokeWidth="10" strokeLinecap="round" />
          <g className="intro-low a" style={{ transformOrigin: "160px 98px", animationDelay: "0s" }}>
            <path d="M160 98 L160 120" stroke="#C25200" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="163" cy="122" rx="7" ry="4" fill="#9A3F00" />
          </g>
        </g>
        <path d="M58 64 C66 44 104 40 140 46 C162 48 176 54 180 62 C172 80 150 86 130 82 C108 88 78 88 60 78 Z" fill="#F07A1A" />
        <ellipse cx="76" cy="68" rx="20" ry="18" fill="#E86400" />
        <ellipse cx="150" cy="66" rx="24" ry="20" fill="#F58A2C" />
        <path d="M70 84 C100 92 130 92 150 84" stroke="#FFC38A" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".6" />
        <path d="M168 34 C176 12 206 12 216 32 C232 40 230 66 212 76 C206 92 182 92 172 78 C156 66 156 46 168 34Z" fill="#8A3A00" />
        <path d="M172 40 C178 26 196 24 204 34 M178 70 C186 80 200 82 208 72 M190 24 l4 -8 l4 9 M210 36 l8 -4 l-3 9" stroke="#5E2700" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="198" cy="54" rx="16" ry="14" fill="#F9A04B" />
        <circle cx="186" cy="40" r="5" fill="#F07A1A" />
        <ellipse cx="212" cy="60" rx="9" ry="7" fill="#FFD9B0" />
        <ellipse cx="219" cy="56" rx="3.2" ry="2.4" fill="#2a1200" />
        <path d="M208 66 q5 3 10 0" stroke="#7A3300" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse cx="203" cy="48" rx="2.6" ry="2.2" fill="#2a1200" />
      </g>
    </svg>
  );
}

/**
 * Opening animation: a lion is on screen from the first frame, runs to the middle,
 * leaps and flips into the brand logo, then the name rises letter by letter.
 * Pure CSS (server-rendered), once per browser session, ~2.7s.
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
          <div className="intro-leap">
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
        </div>
        <div className="intro-word">
          {WORD.split(" ").map((w, wi) => (
            <span key={wi} className="intro-w" style={{ ["--i" as string]: wi }}>
              <span>{w}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
