"use client";

import type React from "react";
import CartDrawer from "@/components/CartDrawer";
import OnboardingModal from "@/components/OnboardingModal";
import LionPassDrawer from "@/components/CustomerQRCode";
import ItemDialog from "@/components/ItemDialog";
import FloatingDock from "@/components/FloatingDock";
import TrackerModal from "@/components/TrackerModal";
import WaReminder from "@/components/WaReminder";
import { useApp } from "@/store/app-store";
import MetaPixel from "@/components/MetaPixel";
import type { AddOn } from "@/lib/add-ons";
import type { ZoneDTO } from "@/lib/types";

/** Every drawer / modal the storefront needs, mounted once per page. */
export default function StoreOverlays({
  zones = [],
  promo,
  whatsapp,
  hours,
  addOns,
  pixelId,
}: {
  zones?: ZoneDTO[];
  whatsapp?: string;
  hours?: unknown;
  addOns?: AddOn[];
  pixelId?: unknown;
  promo?: { enabled: boolean; textAr?: string; textEn?: string; title?: string; code?: string } | null;
}) {
  const passOpen = useApp((s) => s.passOpen);
  const setPassOpen = useApp((s) => s.setPassOpen);
  return (
    <>
      <MetaPixel id={pixelId} />
      <CartDrawer hours={hours} addOns={addOns} />
      <OnboardingModal zones={zones} whatsapp={whatsapp} />
      <LionPassDrawer whatsapp={whatsapp} open={passOpen} onClose={() => setPassOpen(false)} />
      <ItemDialog />
      <TrackerModal whatsapp={whatsapp} />
      <WaReminder whatsapp={whatsapp} />
      <FloatingDock
        whatsapp={whatsapp}
        promo={(promo ?? { enabled: false, title: "", code: "", textAr: "" }) as React.ComponentProps<typeof FloatingDock>["promo"]}
      />
    </>
  );
}
