"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { useApp } from "@/store/app-store";
import { useMounted } from "@/lib/hooks";
import { rebuildCart } from "@/lib/reorder";
import { stripEmoji } from "@/lib/text";
import type { MenuItemDTO } from "@/lib/types";

/** "Order the same again": the last order from this device, one tap, at today's prices. Also handles /menu?again=ORDER. */
export default function ReorderStrip({ items }: { items: MenuItemDTO[] }) {
  const mounted = useMounted();
  const params = useSearchParams();
  const router = useRouter();
  const recent = useApp((s) => s.recentOrders);
  const addItem = useApp((s) => s.addItem);
  const setCartOpen = useApp((s) => s.setCartOpen);
  const pushToast = useApp((s) => s.pushToast);
  const handled = useRef("");

  const again = (orderNumber: string) => {
    const lines = useApp.getState().recentOrders.find((o) => o.orderNumber === orderNumber)?.lines ?? [];
    const { items: found, missing } = rebuildCart(lines, items);
    for (const f of found) addItem(f.item, f.qty);
    if (missing.length) pushToast({ title: "أصناف مش متاحة دلوقتي", desc: missing.map(stripEmoji).join("، "), tone: "warn" });
    if (found.length) setCartOpen(true);
  };

  const wanted = params.get("again") ?? "";
  useEffect(() => {
    if (!wanted || handled.current === wanted) return;
    handled.current = wanted;
    again(wanted);
    router.replace("/menu", { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  const last = mounted ? recent.find((o) => o.lines?.length) : undefined;
  if (!last?.lines) return null;
  return (
    <button
      type="button"
      onClick={() => again(last.orderNumber)}
      className="flex w-full items-center gap-3 rounded-[1.6rem] border border-brand-500/30 bg-brand-500/10 p-3.5 text-start transition hover:bg-brand-500/15"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-500 text-white">
        <RotateCcw className="size-5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold">اطلب نفس طلبك اللي فات</span>
        <span className="block truncate text-xs font-semibold text-ink-2">{last.lines.map((l) => `${stripEmoji(l.nameAr)} × ${l.qty}`).join("، ")}</span>
      </span>
    </button>
  );
}
