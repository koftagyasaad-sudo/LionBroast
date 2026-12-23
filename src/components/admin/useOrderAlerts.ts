"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const EVERY_MS = 20_000;

let ctx: AudioContext | null = null;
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
  toggle: () => void;
  /** changes whenever any order was added or updated */
  version: number;
  waiting: number;
  /** the last checks failed: orders may be arriving unseen */
  offline: boolean;
  /** ask again now (after changing an order here), quietly */
  recheck: () => void;
}

/**
 * New-order sound. Off until someone presses the button on this device (browsers need that tap for sound anyway, and
 * nothing is asked of the server before it). Rings on every new order and keeps ringing while any is unconfirmed.
 */
export function useOrderAlerts(): OrderAlerts {
  const [on, setOn] = useState(false);
  const [state, setState] = useState({ v: 0, waiting: 0 });
  const [offline, setOffline] = useState(false);
  const checkNow = useRef<(quiet?: boolean) => void>(() => {});
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  const toggle = useCallback(() => {
    setOn((v) => {
      if (!v) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        ctx ??= AC ? new AC() : null;
        ring();
      }
      return !v;
    });
  }, []);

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
        setState((p) => (p.v === j.v ? p : { v: j.v, waiting: j.waiting }));
        if (j.waiting > 0 && !quiet) ring();
      } catch {
        if (alive && ++fails >= 2) {
          setOffline(true);
          ring();
        }
      }
    };
    checkNow.current = (quiet) => void check(quiet);
    void check();
    const id = setInterval(() => void check(), EVERY_MS);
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
  }, [on]);

  // the browser tab itself says how many are waiting
  useEffect(() => {
    const plain = document.title.replace(/^\(\d+\) /, "");
    document.title = on && state.waiting > 0 ? `(${state.waiting}) ${plain}` : plain;
  }, [on, state.waiting]);

  const recheck = useCallback(() => checkNow.current(true), []);
  return { on, toggle, version: state.v, waiting: on ? state.waiting : 0, offline, recheck };
}
