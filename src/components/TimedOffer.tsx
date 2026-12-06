"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, ShoppingBasket, X } from "lucide-react";
import { useApp } from "@/store/app-store";

type Offer = { id: string; title: string; text: string; btnText: string; link: string; endsAt: number; price: number; image: string | null };

const DISMISS_KEY = "offer-dismissed";

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, "0");
}

/**
 * Timed-offer popup. The end time comes from the server (/api/offer), so the countdown
 * is the same for everyone and does not restart on reload or when the visitor comes back.
 * When it reaches zero the popup disappears for good.
 */
export default function TimedOffer() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(0);
  const offset = useRef(0); // server time − device time
  const offerRef = useRef<Offer | null>(null);
  const introWasUp = useRef(false);
  const autoShown = useRef<string | null>(null);

  const addItem = useApp((st) => st.addItem);
  const setCartOpen = useApp((st) => st.setCartOpen);

  // an offer that is no longer running must not stay in the cart
  const dropOfferLines = useCallback((keepId?: string) => {
    const st = useApp.getState();
    st.cart.filter((c) => c.id.startsWith("offer:") && c.id !== `offer:${keepId}`).forEach((c) => st.removeItem(c.key));
  }, []);

  const skip = pathname.startsWith("/admin") || pathname.startsWith("/checkout") || pathname.startsWith("/pass");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/offer", { cache: "no-store" });
      const j = await res.json();
      // the CDN may hand out a copy that is a few seconds old: add its age so the countdown stays exact
      offset.current = Number(j.now) + (Number(res.headers.get("age")) || 0) * 1000 - Date.now();
      const o: Offer | null = j.offer ?? null;
      offerRef.current = o;
      setOffer(o);
      if (!o) setOpen(false);
      dropOfferLines(o?.id);
    } catch {}
  }, [dropOfferLines]);

  useEffect(() => {
    if (skip) return;
    void load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [load, skip]);

  // one tick per second: update the countdown, hide when finished, auto-open once the splash is gone
  useEffect(() => {
    if (skip) return;
    const tick = () => {
      const o = offerRef.current;
      if (!o) return;
      const remaining = o.endsAt - (Date.now() + offset.current);
      if (remaining <= 0) {
        offerRef.current = null;
        setOffer(null);
        setOpen(false);
        dropOfferLines();
        return;
      }
      setLeft(remaining);
      const introUp = !!document.getElementById("intro");
      if (introUp) introWasUp.current = true;
      if (!introUp && autoShown.current !== o.id) {
        autoShown.current = o.id;
        let dismissed = false;
        try {
          dismissed = sessionStorage.getItem(DISMISS_KEY) === o.id;
        } catch {}
        if (!dismissed) setOpen(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [skip, offer, dropOfferLines]);

  // the splash "العروض" button asks for the offer explicitly
  useEffect(() => {
    const on = () => {
      if (offerRef.current) {
        autoShown.current = offerRef.current.id;
        setOpen(true);
      }
    };
    window.addEventListener("show-offer", on);
    return () => window.removeEventListener("show-offer", on);
  }, []);

  const close = () => {
    setOpen(false);
    try {
      if (offerRef.current) sessionStorage.setItem(DISMISS_KEY, offerRef.current.id);
    } catch {}
  };

  if (skip || !offer) return null;

  const total = Math.max(0, Math.floor(left / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] grid place-items-center p-4" dir="rtl">
          <motion.button
            aria-label="close"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#2a1203]/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="relative w-full max-w-sm overflow-hidden rounded-[2rem] border-[3px] border-brand-500 bg-white p-6 text-center shadow-[0_30px_80px_-20px_rgba(255,106,0,0.6)] dark:bg-surface"
          >
            <button onClick={close} aria-label="إغلاق" className="absolute end-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-white/85 text-ink-2 shadow transition hover:text-ink">
              <X className="size-4" />
            </button>
            {offer.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={offer.image} alt={offer.title} className="-mx-6 -mt-6 mb-4 h-44 w-[calc(100%+3rem)] max-w-none object-cover" />
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-extrabold text-white">
              <Clock className="size-3.5" />
              عرض لفترة محدودة
            </span>
            <h3 className="heading mt-4 text-2xl text-ink">{offer.title}</h3>
            {offer.text && <p className="mt-2 text-sm font-semibold leading-relaxed text-ink-2">{offer.text}</p>}

            {offer.price > 0 && (
              <p className="mt-3 text-3xl font-extrabold text-brand-600">
                {offer.price} <span className="text-base">ج</span>
              </p>
            )}

            <div className="mt-5 flex items-center justify-center gap-2" dir="ltr" aria-live="off">
              {[
                [pad(h), "ساعة"],
                [pad(m), "دقيقة"],
                [pad(s), "ثانية"],
              ].map(([v, l], i) => (
                <div key={i} className="w-[4.2rem] rounded-2xl bg-gradient-to-b from-brand-400 to-brand-600 py-2 text-white shadow-lg">
                  <div className="text-2xl font-extrabold tabular-nums leading-none">{v}</div>
                  <div className="mt-1 text-[10px] font-bold opacity-90">{l}</div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                close();
                if (offer.price > 0) {
                  addItem(
                    {
                      key: `offer:${offer.id}`,
                      id: `offer:${offer.id}`,
                      nameAr: offer.title,
                      nameEn: offer.title,
                      image: offer.image,
                      unitPrice: offer.price,
                      flavor: null,
                      sizeId: null,
                      sizeLabel: null,
                    },
                    1,
                  );
                  setCartOpen(true);
                } else {
                  router.push(offer.link || "/menu");
                }
              }}
              className="btn btn-primary btn-lg mt-6 w-full"
            >
              {offer.price > 0 && <ShoppingBasket className="size-5" strokeWidth={2} />}
              {offer.price > 0 ? `${offer.btnText} — ${offer.price} ج` : offer.btnText}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
