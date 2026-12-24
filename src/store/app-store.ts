"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Lang } from "@/lib/i18n";
import type { OrderedLine } from "@/lib/reorder";
import type { MenuItemDTO } from "@/lib/types";

export type Theme = "dark" | "light";

export interface CustomerProfile {
  name: string;
  primaryPhone: string;
  secondaryPhone?: string;
  street: string;
  building?: string;
  flat?: string;
  landmark?: string;
  zoneId: string;
  zoneName?: string;
}

export interface CartItem {
  /** composite key: itemId + size + flavor */
  key: string;
  id: string;
  nameAr: string;
  nameEn: string;
  image?: string | null;
  unitPrice: number;
  qty: number;
  flavor?: "original" | "spicy" | null;
  sizeId?: string | null;
  sizeLabel?: string | null;
  /** free-text note the customer wrote for this line (e.g. no onions) */
  note?: string;
}

export interface RecentOrder {
  orderNumber: string;
  total: number;
  createdAt: string;
  zone: string;
  /** what was ordered, for "order the same again" */
  lines?: OrderedLine[];
}

/** An order still to be confirmed by sending its WhatsApp message. */
export interface WaPending {
  orderNumber: string;
  total: number;
  at: number;
  waText: string;
  ids: string[];
  /** WhatsApp was opened from the button */
  opened?: boolean;
  /** the customer says the message was sent */
  said?: boolean;
}

export interface Toast {
  id: number;
  title: string;
  desc?: string;
  tone?: "ok" | "fire" | "warn";
}

interface AppState {
  /* persisted */
  lang: Lang;
  theme: Theme;
  /** true = no click sound / vibration */
  fxMuted: boolean;
  onboarded: boolean; // modal was completed or skipped once
  customer: CustomerProfile | null;
  customerCode: string | null;
  cart: CartItem[];
  recentOrders: RecentOrder[];
  waPending: WaPending | null;

  /* ephemeral UI */
  cartOpen: boolean;
  onboardingOpen: boolean;
  onboardingReason: "auto" | "cart" | "pass" | "edit";
  passOpen: boolean;
  trackerOpen: boolean;
  promoClosed: boolean;
  toasts: Toast[];
  dialogItem: MenuItemDTO | null;
  /** last item added, for the little "added to bag" peek */
  lastAdded: { key: string; nameAr: string; image?: string | null; unitPrice: number; qty: number; sizeLabel?: string | null; at: number } | null;
  clearLastAdded: () => void;

  /* actions */
  setLang: (l: Lang) => void;
  openItemDialog: (item: MenuItemDTO) => void;
  closeItemDialog: () => void;
  setTheme: (t: Theme) => void;
  setFxMuted: (m: boolean) => void;
  setCartOpen: (v: boolean) => void;
  openOnboarding: (reason: AppState["onboardingReason"]) => void;
  closeOnboarding: () => void;
  /** code = null keeps the details on this device without a loyalty card */
  completeOnboarding: (c: CustomerProfile, code: string | null) => void;
  skipOnboarding: () => void;
  setCustomerCode: (code: string) => void;
  setPassOpen: (v: boolean) => void;
  setTrackerOpen: (v: boolean) => void;
  setPromoClosed: (v: boolean) => void;

  addItem: (item: Omit<CartItem, "qty">, qty: number) => void;
  setQty: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  setNote: (key: string, note: string) => void;
  clearCart: () => void;
  pushRecentOrder: (o: RecentOrder) => void;
  setWaPending: (o: WaPending | null) => void;
  updateWaPending: (p: Partial<WaPending>) => void;
  pushToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: number) => void;
}

let toastSeq = 1;

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      lang: "ar",
      theme: "light",
      fxMuted: false,
      onboarded: false,
      customer: null,
      customerCode: null,
      cart: [],
      recentOrders: [],
      waPending: null,

      cartOpen: false,
      onboardingOpen: false,
      onboardingReason: "auto",
      passOpen: false,
      trackerOpen: false,
      promoClosed: false,
      toasts: [],
      dialogItem: null,
      lastAdded: null,
      clearLastAdded: () => set({ lastAdded: null }),

      openItemDialog: (dialogItem) => set({ dialogItem }),
      closeItemDialog: () => set({ dialogItem: null }),

      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
      setFxMuted: (fxMuted) => set({ fxMuted }),
      setCartOpen: (cartOpen) => set({ cartOpen }),
      openOnboarding: (reason) => set({ onboardingOpen: true, onboardingReason: reason }),
      closeOnboarding: () => set({ onboardingOpen: false }),
      // the dialog stays open: it still has the card (or the "you already have one" step) to show
      completeOnboarding: (customer, code) => set({ customer, customerCode: code ?? get().customerCode, onboarded: true }),
      skipOnboarding: () => set({ onboarded: true, onboardingOpen: false }),
      setCustomerCode: (customerCode) => set({ customerCode }),
      setPassOpen: (passOpen) => set({ passOpen }),
      setTrackerOpen: (trackerOpen) => set({ trackerOpen }),
      setPromoClosed: (promoClosed) => set({ promoClosed }),

      addItem: (item, qty) => {
        const cart = [...get().cart];
        const i = cart.findIndex((c) => c.key === item.key);
        if (i >= 0) cart[i] = { ...cart[i], qty: cart[i].qty + qty };
        else cart.push({ ...item, qty });
        set({
          cart,
          lastAdded: { key: item.key, nameAr: item.nameAr, image: item.image, unitPrice: item.unitPrice, qty, sizeLabel: item.sizeLabel, at: Date.now() },
        });
      },
      setQty: (key, qty) => {
        if (qty <= 0) return get().removeItem(key);
        set({ cart: get().cart.map((c) => (c.key === key ? { ...c, qty } : c)) });
      },
      removeItem: (key) => set({ cart: get().cart.filter((c) => c.key !== key) }),
      setNote: (key, note) => set({ cart: get().cart.map((c) => (c.key === key ? { ...c, note: note.slice(0, 120) } : c)) }),
      clearCart: () => set({ cart: [] }),
      pushRecentOrder: (o) =>
        set({ recentOrders: [o, ...get().recentOrders.filter((r) => r.orderNumber !== o.orderNumber)].slice(0, 10) }),
      setWaPending: (o) => set({ waPending: o }),
      updateWaPending: (p) => {
        const cur = get().waPending;
        if (cur) set({ waPending: { ...cur, ...p } });
      },
      pushToast: (t) => {
        const id = toastSeq++;
        set({ toasts: [...get().toasts, { ...t, id }] });
        setTimeout(() => get().dismissToast(id), 4200);
      },
      dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
    }),
    {
      name: "broast-asad-store",
      version: 2,
      // v2: new light glass design. Reset the old dark default once.
      migrate: (persisted: unknown, version: number) => {
        const state = (persisted ?? {}) as Record<string, unknown>;
        if (version < 2) state.theme = "light";
        return state as never;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        lang: s.lang,
        theme: s.theme,
        fxMuted: s.fxMuted,
        onboarded: s.onboarded,
        customer: s.customer,
        customerCode: s.customerCode,
        cart: s.cart,
        recentOrders: s.recentOrders,
        waPending: s.waPending,
      }),
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((a, c) => a + c.qty, 0);
export const cartSubtotal = (items: CartItem[]) =>
  Math.round(items.reduce((a, c) => a + c.unitPrice * c.qty, 0) * 100) / 100;
