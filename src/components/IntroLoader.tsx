"use client";

import { useEffect, useState } from "react";

const TOTAL_MS = 2900;
const WORD = "بروست الأسد";

/**
 * Opening animation: the lion's face (from the logo) is on screen from the first frame,
 * small, peeking out of a den and moving a little; then it melts smoothly into the full
 * logo and the name rises word by word. Pure CSS (server-rendered), once per browser session.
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
        <div className="intro-glow" />
        <div className="intro-box">
          <div className="intro-den">
            <div className="intro-face-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="intro-face" src="/img/loader/face.webp" alt="" width={239} height={300} fetchPriority="high" />
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="intro-logo" src="/img/loader/lion-fill.webp" alt="" width={305} height={320} />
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
