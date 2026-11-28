"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { verifyAdminAction, adminLogoutAction, adminSessionAction } from "@/app/actions";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminGate() {
  const [authed, setAuthed] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [imgError, setImgError] = useState(false);

  // The session lives in an httpOnly cookie set by the server; the browser never
  // stores or sees the passcode.
  useEffect(() => {
    let alive = true;
    adminSessionAction()
      .then((r) => alive && setAuthed(Boolean(r?.ok)))
      .catch(() => undefined)
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  const login = async () => {
    const trimmed = code.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await verifyAdminAction(trimmed);
      if (res?.ok) {
        setCode("");
        setAuthed(true);
      } else {
        setErrorMsg(res?.error || "Wrong passcode — access denied.");
        setDenied(true);
        setTimeout(() => setDenied(false), 900);
      }
    } catch {
      setErrorMsg("تعذر الاتصال بالسيرفر. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <div className="grid min-h-svh place-items-center bg-carbon-950" />;

  if (authed) {
    return (
      <AdminShell
        onLogout={async () => {
          await adminLogoutAction().catch(() => undefined);
          setAuthed(false);
        }}
      />
    );
  }

  return (
    <div className="grid min-h-svh place-items-center bg-carbon-950 p-4 text-white">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-sm rounded-[32px] border border-white/10 bg-carbon-900 p-8 text-center shadow-2xl"
      >
        {!imgError ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/img/icon-512.png"
            alt="logo"
            onError={() => setImgError(true)}
            className="mx-auto size-16 rounded-2xl object-cover ring-2 ring-brand-500/60"
          />
        ) : (
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-500/15 text-3xl ring-2 ring-brand-500/60">
            🦁
          </div>
        )}

        <h1 className="mt-4 text-2xl font-extrabold">غرفة التحكم</h1>
        <p className="mt-1 text-xs text-white/50">Broast El-Assad — Admin Control Room</p>

        <motion.div
          animate={denied ? { x: [0, -10, 10, -8, 8, 0] } : {}}
          transition={{ duration: 0.45 }}
          className="mt-6"
        >
          <div className="relative">
            <KeyRound className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-white/40" />
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && login()}
              placeholder="Enter Admin Passcode"
              className="w-full rounded-2xl border border-white/10 bg-carbon-950 py-3.5 ps-11 pe-4 text-sm font-bold outline-none placeholder:text-white/30 focus:border-brand-500"
            />
          </div>
        </motion.div>

        <button
          onClick={login}
          disabled={busy}
          className="glow-brand mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 py-3.5 text-sm font-extrabold transition hover:scale-[1.01] disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4.5 animate-spin" /> : <Lock className="size-4.5" />}
          Enter the Den
        </button>

        {(denied || errorMsg) && (
          <p className="mt-3 text-xs font-bold text-red-400">{errorMsg || "Wrong passcode — access denied."}</p>
        )}
      </motion.div>
    </div>
  );
}
