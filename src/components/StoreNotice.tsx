"use client";

import { useEffect, useState } from "react";
import { Clock, Flame } from "lucide-react";
import { parseStoreHours, storeStatus, type StoreStatus } from "@/lib/store-hours";

/** Open / busy / closed, worked out on the visitor's device from the hours in the page (no requests). Null until mounted. */
export function useStoreStatus(hours: unknown): StoreStatus | null {
  const [status, setStatus] = useState<StoreStatus | null>(null);
  const key = typeof hours === "string" ? hours : JSON.stringify(hours ?? null);
  useEffect(() => {
    const parsed = parseStoreHours(key);
    const tick = () => setStatus((prev) => {
      const next = storeStatus(parsed, new Date());
      return prev && prev.open === next.open && prev.message === next.message ? prev : next;
    });
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [key]);
  return status;
}

/** A line for customers while the restaurant is closed or busier than usual. Nothing otherwise. */
export default function StoreNotice({ hours, className = "" }: { hours?: unknown; className?: string }) {
  const status = useStoreStatus(hours);
  if (!status?.message) return null;
  const Icon = status.open ? Flame : Clock;
  return (
    <p
      role="status"
      dir="rtl"
      className={`flex items-start gap-2 rounded-2xl border px-4 py-3 text-xs font-bold leading-relaxed ${
        status.open ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300" : "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300"
      } ${className}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      {status.message}
    </p>
  );
}
