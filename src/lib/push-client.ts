"use client";

import { adminPushKeyAction, adminPushSubscribeAction, adminPushUnsubscribeAction } from "@/app/admin-actions";

/** on / off, "install" = iPhone that must add the page to the home screen first, "denied" = blocked in the browser. */
export type PushState = "on" | "off" | "install" | "denied" | "unsupported";
const SAVED = "push-saved";

const ua = () => navigator.userAgent;
const isApple = () => /iPhone|iPad|iPod/.test(ua()) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function deviceName() {
  const u = ua();
  const os = /iPhone/.test(u) ? "iPhone" : isApple() ? "iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "جهاز";
  return `${os} · ${/Edg/.test(u) ? "Edge" : /Firefox/.test(u) ? "Firefox" : /Chrome|CriOS/.test(u) ? "Chrome" : "Safari"}`;
}
async function registration() {
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}
const mark = (v: string | null) => {
  try {
    if (v) localStorage.setItem(SAVED, v);
    else localStorage.removeItem(SAVED);
  } catch {}
};
const stamp = (endpoint: string) => `${new Date().toISOString().slice(0, 10)}|${endpoint}`;

async function send(sub: PushSubscription, test: boolean) {
  const j = sub.toJSON();
  const res = await adminPushSubscribeAction({ endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "", device: deviceName(), test });
  if (!res.success) throw new Error(res.error);
  mark(stamp(sub.endpoint));
  return res.sent;
}

async function subscribe(test: boolean) {
  const reg = await registration();
  const k = await adminPushKeyAction();
  if (!k.success) throw new Error(k.error);
  const key = Uint8Array.from(atob(k.key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  const theirs = sub?.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  if (sub && (!theirs || theirs.some((b, i) => b !== key[i]))) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  return send(sub, test);
}

/** Where this device stands. Also saves the subscription again once a day, in case the server lost it. */
export async function pushState(): Promise<PushState> {
  if (!supported()) return isApple() && !installed() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";
  try {
    const sub = await (await registration()).pushManager.getSubscription();
    if (!sub) return "off";
    let saved = "";
    try {
      saved = localStorage.getItem(SAVED) ?? "";
    } catch {}
    if (saved !== stamp(sub.endpoint)) await send(sub, false);
    return "on";
  } catch {
    return "off";
  }
}

/** Must be called from a tap: the browser asks the user for permission. */
export async function enablePush(): Promise<{ state: PushState; error?: string }> {
  if (!supported()) return { state: await pushState() };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { state: permission === "denied" ? "denied" : "off" };
  try {
    const sent = await subscribe(true);
    return { state: "on", error: sent ? undefined : "اتفعلت، بس إشعار التجربة موصلش. جرّب بطلب حقيقي." };
  } catch (e) {
    const msg = e instanceof Error && /^[\u0600-\u06FF]/.test(e.message) ? e.message : "الإشعارات متفعلتش. راجع النت وجرّب تاني.";
    return { state: "off", error: msg };
  }
}

export async function disablePush() {
  mark(null);
  if (!supported()) return;
  try {
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (!sub) return;
    await adminPushUnsubscribeAction(sub.endpoint).catch(() => null);
    await sub.unsubscribe();
  } catch {}
}

/** Someone else may have signed in on this device: tie its notifications to the new account on the next check. */
export const forgetPushOwner = () => mark(null);
