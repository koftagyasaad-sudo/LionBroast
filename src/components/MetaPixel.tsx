"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { startPixel, track } from "@/lib/pixel";
import { useApp } from "@/store/app-store";

let lastPath = "";

/** Loads the pixel (if one is set in the dashboard) after the page is ready, and reports page views and cart additions. */
export default function MetaPixel({ id }: { id?: unknown }) {
  const pathname = usePathname() || "/";
  const lastAdded = useApp((s) => s.lastAdded);
  const seen = useRef<number>(0);

  useEffect(() => {
    if (!id) return;
    const go = () => {
      startPixel(id);
      if (lastPath === pathname) return;
      lastPath = pathname;
      track("PageView");
      if (pathname === "/checkout") {
        const cart = useApp.getState().cart;
        if (cart.length) track("InitiateCheckout", { currency: "EGP", value: cart.reduce((a, c) => a + c.unitPrice * c.qty, 0), num_items: cart.length });
      }
    };
    const t = setTimeout(go, 1200);
    return () => clearTimeout(t);
  }, [id, pathname]);

  useEffect(() => {
    if (!id || !lastAdded || seen.current === lastAdded.at) return;
    seen.current = lastAdded.at;
    startPixel(id);
    track("AddToCart", { currency: "EGP", value: lastAdded.unitPrice * lastAdded.qty, content_type: "product", content_ids: [lastAdded.key.split("|")[0]], content_name: lastAdded.nameAr });
  }, [id, lastAdded]);

  return null;
}
