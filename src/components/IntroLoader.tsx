"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UtensilsCrossed, ArrowLeft, Tag } from "lucide-react";

/** A lion seen from above (bird's-eye), facing right. Legs, tail and body are animated with CSS. */
function TopLion() {
  const paw = (cx: number, cy: number, cls: string) => (
    <g className={`il-paw ${cls}`}>
      <ellipse cx={cx} cy={cy} rx="15" ry="9" fill="#D9620F" />
      <ellipse cx={cx + 9} cy={cy} rx="6" ry="7.5" fill="#F7A55A" />
    </g>
  );
  return (
    <svg viewBox="0 0 230 120" className="il-lion" aria-hidden="true">
      <ellipse cx="112" cy="64" rx="92" ry="34" fill="#7c2d12" opacity=".18" className="il-shadow" />
      <g className="il-tail">
        <path d="M52 60 C34 60 26 48 12 52" stroke="#E86A12" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="10" cy="52" r="7.5" fill="#7A3300" />
      </g>
      {paw(68, 26, "a")}
      {paw(68, 94, "b")}
      {paw(150, 28, "b")}
      {paw(150, 92, "a")}
      <g className="il-body">
        <ellipse cx="110" cy="60" rx="60" ry="27" fill="#F07A1A" />
        <ellipse cx="78" cy="60" rx="24" ry="25" fill="#EA6C10" />
        <path d="M60 60 L150 60" stroke="#C9520A" strokeWidth="5" strokeLinecap="round" opacity=".55" />
        <ellipse cx="126" cy="52" rx="20" ry="8" fill="#FFB36B" opacity=".35" />
      </g>
      <g className="il-head">
        <path
          d="M160 60 l-6 -26 l14 10 l6 -16 l9 15 l13 -8 l-1 17 l15 -2 l-9 12 l12 8 l-12 8 l9 12 l-15 -2 l1 17 l-13 -8 l-9 15 l-6 -16 l-14 10 z"
          fill="#8A3A00"
        />
        <circle cx="182" cy="60" r="22" fill="#A44606" />
        <circle cx="176" cy="44" r="5" fill="#F07A1A" />
        <circle cx="176" cy="76" r="5" fill="#F07A1A" />
        <ellipse cx="186" cy="60" rx="17" ry="15" fill="#F58A2C" />
        <ellipse cx="199" cy="60" rx="9" ry="8" fill="#FFD9B0" />
        <ellipse cx="206" cy="60" rx="3" ry="4" fill="#2a1200" />
        <ellipse cx="190" cy="52" rx="2.4" ry="1.8" fill="#2a1200" />
        <ellipse cx="190" cy="68" rx="2.4" ry="1.8" fill="#2a1200" />
      </g>
    </svg>
  );
}

const SEEN = "intro-seen";

/**
 * Opening: a lion (seen from above) chases a Simba sandwich to the middle of the screen,
 * they vanish in a flash, the logo spins in (3D) and two buttons appear: Menu / Enter the site.
 * Pure CSS motion, server-rendered so it shows on the very first paint. Once per browser session.
 */
export default function IntroLoader() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [state, setState] = useState<"on" | "leaving" | "off">("on");
  const [step, setStep] = useState<"main" | "choose">("main");
  const [noOffers, setNoOffers] = useState(false);
  const [offers, setOffers] = useState<{ timed: boolean; promo: boolean } | null>(null);

  const skip = pathname.startsWith("/admin") || pathname.startsWith("/checkout") || pathname.startsWith("/pass");

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN) === "1";
    } catch {}
    if (seen || skip) {
      setState("off");
      window.dispatchEvent(new Event("intro-done"));
      return;
    }
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [skip]);

  // know in advance whether there are offers, so the choice below is instant
  useEffect(() => {
    if (skip) return;
    fetch("/api/offer", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setOffers({ timed: Boolean(j.offer), promo: Boolean(j.promo) }))
      .catch(() => setOffers({ timed: false, promo: false }));
  }, [skip]);

  const chooseOffers = () => {
    if (offers?.timed) {
      close("/");
      setTimeout(() => window.dispatchEvent(new Event("show-offer")), 500);
    } else if (offers?.promo) {
      close("/");
      setTimeout(() => window.dispatchEvent(new Event("open-promo")), 500);
    } else {
      setNoOffers(true);
      setTimeout(() => close("/menu"), 1500);
    }
  };

  const close = (to?: string) => {
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {}
    if (to && to !== pathname) router.push(to);
    setState("leaving");
    document.documentElement.style.overflow = "";
    setTimeout(() => {
      setState("off");
      window.dispatchEvent(new Event("intro-done"));
    }, 380);
  };

  if (state === "off" || skip) return null;
  return (
    <div id="intro" className={state === "leaving" ? "il-leave" : ""}>
      <div className="il-track">
        <div className="il-runners">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="il-simba" src="/img/loader/simba.webp" alt="" width={180} height={128} fetchPriority="high" />
          <TopLion />
        </div>
      </div>
      <div className="il-flash" />

      <div className="il-center">
        <div className="il-logo-wrap">
          <div className="il-ring" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="il-logo" src="/img/loader/lion-fill.webp" alt="بروست الأسد" width={305} height={320} />
        </div>
        <div className="il-name">بروست الأسد</div>
        {step === "main" ? (
          <div className="il-actions">
            <button onClick={() => setStep("choose")} className="btn btn-primary btn-md">
              <UtensilsCrossed className="size-4" strokeWidth={2} />
              اطلب الآن
            </button>
            <button onClick={() => close()} className="btn btn-glass btn-md">
              ادخل الموقع
              <ArrowLeft className="size-4" strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div className="il-actions" style={{ flexDirection: "column", alignItems: "center" }}>
            {noOffers ? (
              <p className="rounded-full bg-white/90 px-5 py-2.5 text-sm font-extrabold text-brand-700 shadow-lg">مفيش عروض متاحة دلوقتي — هننقلك للمنيو</p>
            ) : (
              <>
                <p className="text-sm font-extrabold text-ink">تحب تروح فين؟</p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button onClick={() => close("/menu")} className="btn btn-primary btn-md">
                    <UtensilsCrossed className="size-4" strokeWidth={2} />
                    المنيو
                  </button>
                  <button onClick={chooseOffers} className="btn btn-glass btn-md">
                    <Tag className="size-4" strokeWidth={2} />
                    العروض
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
