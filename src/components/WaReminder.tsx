"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, X } from "lucide-react";
import { useWaPending } from "@/lib/hooks";
import WaConfirm from "@/components/WaConfirm";

/** Came back to the site without confirming the order on WhatsApp: a dialog, then a small button that stays. */
export default function WaReminder({ whatsapp }: { whatsapp?: string }) {
  const pathname = usePathname();
  const order = useWaPending();
  const [closed, setClosed] = useState("");
  const show = Boolean(order && !order.said && !pathname.startsWith("/checkout"));

  useEffect(() => {
    try {
      setClosed(sessionStorage.getItem("wa-later") ?? "");
    } catch {}
  }, []);
  const later = () => {
    if (!order) return;
    setClosed(order.orderNumber);
    try {
      sessionStorage.setItem("wa-later", order.orderNumber);
    } catch {}
  };

  if (!order || !show) return null;
  const open = closed !== order.orderNumber;
  return (
    <>
      {!open && (
        <button type="button" onClick={() => setClosed("")} className="fixed bottom-6 start-4 z-[69] flex items-center gap-2 rounded-full bg-[#128c4a] px-4 py-3 text-xs font-extrabold text-white shadow-2xl md:start-6" dir="rtl">
          <MessageCircle className="size-4" strokeWidth={2.2} /> أكّد طلبك
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[89] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} dir="rtl">
            <div className="absolute inset-0 bg-[#2a1203]/55 backdrop-blur-sm" />
            <motion.div role="dialog" aria-modal="true" aria-label="تأكيد الطلب على الواتساب" initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} className="relative max-h-[90svh] w-full max-w-md overflow-y-auto rounded-[2rem] border border-line bg-surface p-6 pt-12 shadow-2xl">
              <button type="button" onClick={later} aria-label="بعدين" className="absolute end-4 top-4 flex items-center gap-1 rounded-full bg-ink/5 px-3 py-1.5 text-xs font-bold text-ink-2">
                بعدين <X className="size-3.5" />
              </button>
              <WaConfirm order={order} whatsapp={whatsapp} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
