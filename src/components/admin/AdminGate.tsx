"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { verifyAdminAction, adminLogoutAction, adminSessionAction } from "@/app/actions";
import { disablePush, forgetPushOwner } from "@/lib/push-client";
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
        forgetPushOwner();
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

  if (!ready) return <div className="grid min-h-svh place-items-center" />;

  if (authed) {
    return (
      <AdminShell
        onLogout={async () => {
          await disablePush(); // this device stops receiving orders
          await adminLogoutAction().catch(() => undefined);
          setAuthed(false);
        }}
      />
    );
  }

  return (
    <div className="grid min-h-svh place-items-center p-4 text-ink">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="glass-strong w-full max-w-sm rounded-[2.5rem] p-8 text-center"
      >
        {!imgError ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/img/icon-192.png"
            alt="logo"
            onError={() => setImgError(true)}
            className="mx-auto size-16 rounded-full bg-white object-cover ring-1 ring-brand-500/30"
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src="/img/lion-orange.webp" alt="" className="mx-auto size-16 rounded-full bg-white p-2 ring-1 ring-brand-500/30" />
        )}

        <h1 className="mt-4 text-2xl font-extrabold">غرفة التحكم</h1>
        <p className="mt-1 text-xs text-ink-2">Broast El-Assad — لوحة إدارة الموقع</p>

        <motion.div animate={denied ? { x: [0, -10, 10, -8, 8, 0] } : {}} transition={{ duration: 0.45 }} className="mt-6">
          <div className="relative">
            <KeyRound className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-2" strokeWidth={1.75} />
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && login()}
              placeholder="كلمة سر الأدمن"
              className="w-full rounded-full border border-line bg-surface/80 py-3.5 ps-11 pe-4 text-sm font-bold outline-none placeholder:text-ink-2/60 focus:border-brand-500"
            />
          </div>
        </motion.div>

        <button onClick={login} disabled={busy} className="btn btn-primary btn-lg mt-4 w-full disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" strokeWidth={1.9} />}
          دخول
        </button>

        {(denied || errorMsg) && (
          <p className="mt-3 text-xs font-bold text-red-600 dark:text-red-400">{errorMsg || "كلمة السر غير صحيحة."}</p>
        )}
      </motion.div>
    </div>
  );
}
