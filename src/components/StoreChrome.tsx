"use client";

import type { ReactNode } from "react";
import type { AddOn } from "@/lib/add-ons";
import type { ZoneDTO } from "@/lib/types";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import StoreOverlays from "@/components/StoreOverlays";

interface Promo {
  enabled: boolean;
  textAr?: string;
  textEn?: string;
  title?: string;
}

interface StoreChromeProps {
  children: ReactNode;
  zones?: ZoneDTO[];
  zonesList?: ZoneDTO[];
  promo?: Promo;
  settings?: any;
  frontend?: any;
  addOns?: AddOn[];
}

/** Shared storefront chrome: header, footer, drawers, modals, floating dock. */
export default function StoreChrome({
  children,
  zones = [],
  zonesList = [],
  promo,
  settings,
  frontend,
  addOns,
}: StoreChromeProps) {
  const resolvedZones = zones.length > 0 ? zones : zonesList;
  const storeData = frontend || settings || {};

  return (
    <>
      <Header settings={storeData} frontend={storeData} promo={promo} />
      <main className="min-h-screen bg-bg text-ink">{children}</main>
      <Footer settings={storeData} frontend={storeData} />
      <StoreOverlays zones={resolvedZones} promo={promo} whatsapp={String(storeData.whatsapp || "")} hours={storeData.storeHours} addOns={addOns} pixelId={storeData.metaPixelId} />
    </>
  );
}
