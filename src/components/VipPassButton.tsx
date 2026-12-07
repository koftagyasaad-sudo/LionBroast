"use client";

import { Crown } from "lucide-react";
import { useApp } from "@/store/app-store";

/** Opens the loyalty card (or the sign-up form for a new customer), same as the header button. */
export default function VipPassButton({ label = "كارت الولاء VIP", className = "" }: { label?: string; className?: string }) {
  const customer = useApp((s) => s.customer);
  const setPassOpen = useApp((s) => s.setPassOpen);
  const openOnboarding = useApp((s) => s.openOnboarding);
  return (
    <button
      type="button"
      onClick={() => (customer ? setPassOpen(true) : openOnboarding("pass"))}
      className={className}
    >
      <Crown className="size-4" strokeWidth={1.9} />
      {label}
    </button>
  );
}
