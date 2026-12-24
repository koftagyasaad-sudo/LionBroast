"use client";

import { CONFIRM_MINUTES } from "@/lib/order-status";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push-client";
import { useCallback, useEffect, useRef, useState } from "react";

const EVERY_MS = 20_000;
/** with notifications on, the server tells the page itself; asking is only a safety net */
const EVERY_MS_WITH_PUSH = 60_000;

let ctx: AudioContext | null = null;
function openSound() {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  ctx ??= AC ? new AC() : null;
}
/** Three rising notes, loud enough for a kitchen. No sound file. */
function ring() {
  if (!ctx) return;
  void ctx.resume().catch(() => {});
  const t0 = ctx.currentTime;
  [660, 880, 1175, 660, 880, 1175].forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    const t = t0 + i * 0.17 + (i > 2 ? 0.25 : 0);
    o.type = "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(ctx!.destination);
    o.start(t);
    o.stop(t + 0.18);
  });
}

export interface OrderAlerts {
  on: boolean;
  /** notifications on this device, which arrive with the page closed */
  push: PushState | null;
  /** what went wrong while switching them on */
  problem: string;
  busy: boolean;
  toggle: () => Promise<void>;
  /** changes whenever any order was added or updated */
  version: number;
  waiting: number;
  /** the last checks failed: orders may be arriving unseen */
  offline: boolean;
  /** ask again now (after changing an order here), quietly */
  recheck: () => void;
}

/**
 * New-order alerts. One button per device: a real notification (page closed or phone locked), plus, while the dashboard is
 * open, a ring and a screen that updates itself. Off until someone presses it; remembered on that device afterwards.
 */
export function useOrderAlerts(): OrderAlerts {
  const [on, setOn] = useState(false);
  const [push, setPush] = useState<PushState | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState({ v: 0, waiting: 0, awaiting: [] as number[] });
  const [offline, setOffline] = useState(false);
  const checkNow = useRef<(quiet?: boolean) => void>(() => {});
  const lastId = useRef<number | null>(null);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  // switched on here before → on again by itself
  useEffect(() => {
    let alive = true;
    void pushState().then((s) => {
      if (!alive) return;
      setPush(s);
      if (s === "on") setOn(true);
    });
    // sound needs one tap anywhere after the page opens
    const wake = () => void openSound();
    window.addEventListener("pointerdown", wake, { once: true });
    return () => {
      alive = false;
      window.removeEventListener("pointerdown", wake);
    };
  }, []);

  const toggle = useCallback(async () => {
    if (busy) return;
    setProblem("");
    // on, but notifications did not start: the button tries again instead of switching off
    if (on && push !== "off") {
      setOn(false);
      setBusy(true);
      await disablePush();
      setPush(await pushState());
      setBusy(false);
      return;
    }
    openSound();
    ring();
    setOn(true);
    setBusy(true);
    const r = await enablePush();
    setPush(r.state);
    setProblem(r.error ?? "");
    setBusy(false);
  }, [on, push, busy]);

  // a notification reached this device: refresh now
  useEffect(() => {
    if (!on || !("serviceWorker" in navigator)) return;
    const heard = (e: MessageEvent) => e.data?.type === "order-push" && checkNow.current();
    navigator.serviceWorker.addEventListener("message", heard);
    return () => navigator.serviceWorker.removeEventListener("message", heard);
  }, [on]);

  useEffect(() => {
    if (!on) return;
    let alive = true;
    let fails = 0;
    const check = async (quiet = false) => {
      try {
        const r = await fetch("/api/orders-pulse", { cache: "no-store" });
        const j = await r.json();
        if (!r.ok || !j.ok) throw new Error();
        if (!alive) return;
        fails = 0;
        setOffline(false);
        setState((p) => (p.v === j.v ? p : { v: j.v, waiting: j.waiting, awaiting: j.awaiting ?? [] }));
        // once for every new order, and again and again for one marked "received" that nobody started
        const fresh = lastId.current !== null && j.last > lastId.current;
        lastId.current = j.last;
        if (fresh || (j.waiting > 0 && !quiet)) ring();
      } catch {
        if (alive && ++fails >= 2) {
          setOffline(true);
          ring();
        }
      }
    };
    checkNow.current = (quiet) => void check(quiet);
    void check();
    const id = setInterval(() => void check(), push === "on" ? EVERY_MS_WITH_PUSH : EVERY_MS);
    // a phone or tablet left on the counter should not go to sleep
    const stayAwake = async () => {
      try {
        lock.current = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen") ?? null;
      } catch {}
    };
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      void stayAwake();
      void check();
    };
    void stayAwake();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      alive = false;
      checkNow.current = () => {};
      clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
      void lock.current?.release().catch(() => {});
      lock.current = null;
      setOffline(false);
    };
  }, [on, push]);

  // orders whose hour is over drop out of the count without asking the server
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [on, state.v]);
  const waiting = on ? state.waiting + state.awaiting.filter((t) => now - t < CONFIRM_MINUTES * 60_000).length : 0;

  // the browser tab itself says how many are waiting
  useEffect(() => {
    const plain = document.title.replace(/^\(\d+\) /, "");
    document.title = waiting > 0 ? `(${waiting}) ${plain}` : plain;
  }, [waiting]);

  const recheck = useCallback(() => checkNow.current(true), []);
  return { on, push, problem, busy, toggle, version: state.v, waiting, offline, recheck };
}
