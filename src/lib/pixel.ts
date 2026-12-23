"use client";

/**
 * Meta Pixel. Does nothing at all until a pixel number is saved in the dashboard.
 * Only page views, cart and order values are sent: never a name, phone number or address.
 */
type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[][]; loaded: boolean; version: string; push: unknown };
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let active = "";
export const cleanPixelId = (raw: unknown) => (/^\d{6,20}$/.test(String(raw ?? "").trim()) ? String(raw).trim() : "");

export function startPixel(raw: unknown) {
  const id = cleanPixelId(raw);
  if (!id || active) return;
  active = id;
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as Fbq;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.push = fbq;
    window.fbq = window._fbq = fbq;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  // no automatic collection of button texts or form fields
  window.fbq("set", "autoConfig", false, id);
  window.fbq("init", id);
}

export function track(event: "PageView" | "AddToCart" | "InitiateCheckout" | "Purchase" | "CompleteRegistration", data?: Record<string, unknown>, eventID?: string) {
  if (!active || !window.fbq) return;
  window.fbq("trackSingle", active, event, data ?? {}, eventID ? { eventID } : undefined);
}

export const pixelOn = () => Boolean(active);
