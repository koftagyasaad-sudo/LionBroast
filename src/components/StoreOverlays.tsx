"use client";

import type React from "react";
import CartDrawer from "@/components/CartDrawer";
import OnboardingModal from "@/components/OnboardingModal";
import LionPassDrawer from "@/components/CustomerQRCode";
import ItemDialog from "@/components/ItemDialog";
import FloatingDock from "@/components/FloatingDock";
import TrackerModal from "@/components/TrackerModal";
import { useApp } from "@/store/app-store";
import type { ZoneDTO } from "@/lib/types";

/** Every drawer / modal the storefront needs, mounted once per page. */
export default function StoreOverlays({
  zones = [],
  promo,
  whatsapp,
}: {
  zones?: ZoneDTO[];
  whatsapp?: string;
  promo?: { enabled: boolean; textAr?: string; textEn?: string; title?: string; code?: string } | null;
}) {
  const passOpen = useApp((s) => s.passOpen);
  const setPassOpen = useApp((s) => s.setPassOpen);
  return (
    <>
      <CartDrawer />
      <OnboardingModal zones={zones} />
      <LionPassDrawer open={passOpen} onClose={() => setPassOpen(false)} />
      <ItemDialog />
      <TrackerModal />
      <FloatingDock
        whatsapp={whatsapp}
        promo={(promo ?? { enabled: false, title: "", code: "", textAr: "" }) as React.ComponentProps<typeof FloatingDock>["promo"]}
      />
    </>
  );
}
