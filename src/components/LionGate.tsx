"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Crown, DoorOpen, UserPlus } from "lucide-react";
import { useApp } from "@/store/app-store";

const KEY = "lion-gate-v1";
type Phase = "card" | "walk" | "enter" | "open" | "zoom" | "done";

/** Mane spikes around the head. */
const MANE = (() => {
  const cx = 192, cy = 54, n = 22;
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? 38 : 24;
    const a = (Math.PI * 2 * i) / (n * 2);
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r * 0.95).toFixed(1)}`);
  }
  return pts.join(" ");
})();

function WalkingLion({ walking }: { walking: boolean }) {
  return (
    <svg viewBox="0 0 240 140" className={`w-full overflow-visible ${walking ? "lion-walk" : ""}`} aria-hidden>
      <defs>
        <linearGradient id="lg-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b1908" />
          <stop offset="1" stopColor="#120601" />
        </linearGradient>
        <linearGradient id="lg-mane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5a2709" />
          <stop offset="1" stopColor="#1c0a02" />
        </linearGradient>
      </defs>
      <g className="lion-bob" stroke="rgba(255,150,60,0.55)" strokeWidth="1.4">
        {/* far legs */}
        <rect className="leg-b" x="74" y="84" width="11" height="46" rx="5" fill="#160801" />
        <rect className="leg-a" x="158" y="84" width="11" height="46" rx="5" fill="#160801" />
        {/* tail */}
        <path d="M62 66 C 40 62 30 40 16 36" fill="none" stroke="#2a1105" strokeWidth="6" strokeLinecap="round" />
        <ellipse cx="14" cy="35" rx="8" ry="6" fill="url(#lg-mane)" />
        {/* body */}
        <path d="M60 58 C 82 44 150 44 172 52 C 186 58 188 84 178 92 C 150 100 90 100 68 94 C 52 90 48 66 60 58Z" fill="url(#lg-body)" />
        {/* near legs */}
        <rect className="leg-a" x="62" y="86" width="12" height="46" rx="5" fill="url(#lg-body)" />
        <rect className="leg-b" x="146" y="86" width="12" height="46" rx="5" fill="url(#lg-body)" />
        {/* mane + head */}
        <polygon points={MANE} fill="url(#lg-mane)" />
        <ellipse cx="200" cy="56" rx="19" ry="17" fill="url(#lg-body)" />
        <ellipse cx="216" cy="64" rx="12" ry="9" fill="#2a1105" />
        <circle cx="206" cy="50" r="2.4" fill="#ffb627" stroke="none" />
        <circle cx="224" cy="61" r="2" fill="#0a0301" stroke="none" />
      </g>
    </svg>
  );
}

/** First-visit intro: closed lion den + login/VIP card → a lion walks in → the den opens → logo → site. */
export default function LionGate() {
  const reduce = useReducedMotion();
  const customer = useApp((s) => s.customer);
  const code = useApp((s) => s.customerCode);
  const openOnboarding = useApp((s) => s.openOnboarding);
  const setPassOpen = useApp((s) => s.setPassOpen);
  const [phase, setPhase] = useState<Phase>("card");
  const after = useRef<"register" | "pass" | null>(null);
  const timers = useRef<number[]>([]);

  useLayoutEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1" || new URLSearchParams(location.search).has("nointro");
    } catch {}
    if (seen) setPhase("done");
  }, []);

  useEffect(() => {
    if (phase === "done") {
      document.documentElement.style.overflow = "";
      return;
    }
    document.documentElement.style.overflow = "hidden";
  }, [phase]);

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  const start = useCallback(
    (next: "register" | "pass" | null) => {
      if (phase !== "card") return;
      after.current = next;
      const steps: [Phase, number][] = reduce
        ? [["open", 0], ["zoom", 500], ["done", 900]]
        : [["walk", 0], ["enter", 2100], ["open", 2900], ["zoom", 3900], ["done", 4700]];
      steps.forEach(([p, ms]) => {
        timers.current.push(
          window.setTimeout(() => {
            setPhase(p);
            if (p === "done") {
              try {
                sessionStorage.setItem(KEY, "1");
              } catch {}
              if (after.current === "register") openOnboarding("auto");
              if (after.current === "pass") setPassOpen(true);
            }
          }, ms),
        );
      });
    },
    [phase, reduce, openOnboarding, setPassOpen],
  );

  // Don't hold anyone at the door: continue on its own after a few seconds.
  useEffect(() => {
    if (phase !== "card") return;
    const t = window.setTimeout(() => start(null), 9000);
    return () => clearTimeout(t);
  }, [phase, start]);

  const doorsAngle = phase === "enter" ? 28 : phase === "open" || phase === "zoom" ? 112 : 0;
  const lionX = phase === "card" ? "-95vw" : "0vw";

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="gate"
          dir="rtl"
          className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-6 overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#4a210a_0%,#1a0b03_55%,#0b0401_100%)] px-4"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* embers */}
          {[6, 15, 27, 39, 52, 63, 71, 82, 93].map((x, i) => (
            <span
              key={x}
              className="den-ember pointer-events-none absolute bottom-0 size-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_3px_rgba(255,140,40,0.8)]"
              style={{ left: `${x}%`, animationDelay: `${(i * 0.6) % 4}s` }}
            />
          ))}

          {/* den + lion */}
          <motion.div
            className="relative"
            animate={phase === "zoom" ? { scale: 3.2, opacity: 0 } : { scale: 1, opacity: 1 }}
            transition={{ duration: 0.85, ease: [0.6, 0, 0.3, 1] }}
          >
            <div className="relative h-[min(50svh,420px)] w-[min(72vw,330px)]">
              {/* rock frame */}
              <div className="absolute inset-0 rounded-t-full bg-gradient-to-b from-[#7a4320] via-[#4e2711] to-[#2a1406] shadow-[0_30px_60px_rgba(0,0,0,0.6),inset_0_-20px_40px_rgba(0,0,0,0.5)]">
                <div
                  className="absolute inset-0 rounded-t-full opacity-50 mix-blend-overlay"
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.08' numOctaves='4'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -0.35'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
                  }}
                />
              </div>
              {/* opening with light + logo behind the doors */}
              <div className="absolute inset-x-[9%] bottom-0 top-[8%] overflow-hidden rounded-t-full [perspective:900px]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_60%,#fff3d6_0%,#ffb347_30%,#ff6a00_62%,#7a2a00_100%)]" />
                <motion.img
                  src="/img/lion-white.webp"
                  alt="بروست الأسد"
                  className="absolute left-1/2 top-1/2 w-[62%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_10px_25px_rgba(120,40,0,0.6)]"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={phase === "open" || phase === "zoom" ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.7, delay: phase === "open" ? 0.25 : 0, ease: [0.22, 1, 0.36, 1] }}
                />
                {/* doors */}
                {(["l", "r"] as const).map((side) => (
                  <motion.div
                    key={side}
                    className={`absolute inset-y-0 w-1/2 overflow-hidden ${side === "l" ? "left-0 origin-left" : "right-0 origin-right"}`}
                    style={{
                      backgroundImage:
                        "linear-gradient(180deg, rgba(0,0,0,0.15), rgba(0,0,0,0.55)), repeating-linear-gradient(90deg, #5a2c12 0 20px, #3d1c0a 20px 22px)",
                      boxShadow: side === "l" ? "inset -6px 0 10px rgba(0,0,0,0.6)" : "inset 6px 0 10px rgba(0,0,0,0.6)",
                    }}
                    animate={{ rotateY: side === "l" ? -doorsAngle : doorsAngle }}
                    transition={{ duration: phase === "enter" ? 0.5 : 0.9, ease: [0.5, 0, 0.2, 1] }}
                  >
                    {[30, 72].map((y) => (
                      <div key={y} className="absolute inset-x-0 h-2.5 bg-[#1a0c05] shadow-[0_1px_0_rgba(255,160,80,0.25)]" style={{ top: `${y}%` }} />
                    ))}
                    {/* half of the lion emblem on each door */}
                    <div
                      className={`absolute top-[48%] grid size-16 -translate-y-1/2 place-items-center rounded-full bg-[#2a1206] ring-2 ring-brand-500/70 ${side === "l" ? "-right-8" : "-left-8"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/img/lion-white.webp" alt="" className="size-11 object-contain" />
                    </div>
                  </motion.div>
                ))}
              </div>
              {/* ground glow */}
              <div className="absolute -bottom-3 left-1/2 h-6 w-[130%] -translate-x-1/2 rounded-[50%] bg-black/60 blur-md" />
            </div>

            {/* the lion */}
            {!reduce && (
              <motion.div
                className="pointer-events-none absolute bottom-[-6%] left-1/2 -ml-24 w-48"
                initial={{ x: "-95vw", scale: 1, opacity: 1 }}
                animate={
                  phase === "enter" || phase === "open" || phase === "zoom"
                    ? { x: "0vw", scale: 0.32, y: -40, opacity: 0 }
                    : { x: lionX, scale: 1, y: 0, opacity: 1 }
                }
                transition={phase === "walk" ? { duration: 2.1, ease: "linear" } : { duration: 0.8, ease: "easeIn" }}
              >
                <WalkingLion walking={phase === "walk"} />
              </motion.div>
            )}
          </motion.div>

          {/* login / VIP card */}
          {(
              <motion.div
                key="card"
                initial={{ opacity: 0, y: 30 }}
                animate={phase === "card" ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                style={{ pointerEvents: phase === "card" ? "auto" : "none" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full max-w-sm overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/[0.08] p-5 text-white shadow-[0_30px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl"
              >
                {customer ? (
                  <>
                    <div className="rounded-2xl bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 p-4 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.2em]">
                          <Crown className="size-4" /> LION VIP
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/img/lion-white.webp" alt="" className="size-9 object-contain" />
                      </div>
                      <div className="mt-5 text-lg font-extrabold">{customer.name}</div>
                      {code && (
                        <div className="mt-0.5 font-mono text-sm tracking-widest text-white/85" dir="ltr">
                          {code}
                        </div>
                      )}
                    </div>
                    <p className="mt-3 text-center text-xs font-semibold text-white/75">أهلاً بيك تاني في عرين الأسد</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button onClick={() => start(null)} className="btn btn-primary btn-md justify-center">
                        <DoorOpen className="size-4" /> ادخل العرين
                      </button>
                      <button onClick={() => start("pass")} className="btn btn-glass-dark btn-md justify-center">
                        بطاقتي
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="text-center text-xl font-extrabold">أهلاً بيك في عرين الأسد</h2>
                    <p className="mt-1.5 text-center text-xs font-semibold leading-relaxed text-white/75">
                      سجّل بياناتك مرة واحدة وخد بطاقة VIP، وطلباتك الجاية تبقى أسرع.
                    </p>
                    <div className="mt-4 grid gap-2">
                      <button onClick={() => start("register")} className="btn btn-primary btn-md justify-center">
                        <UserPlus className="size-4" /> سجّل وخد بطاقة VIP
                      </button>
                      <button onClick={() => start(null)} className="btn btn-glass-dark btn-md justify-center">
                        <DoorOpen className="size-4" /> ادخل العرين
                      </button>
                    </div>
                  </>
                )}
                {/* auto-continue progress */}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                  <div className="gate-progress h-full bg-brand-400" />
                </div>
              </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
