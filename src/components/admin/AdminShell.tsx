"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BellRing,
  ChefHat,
  History,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Moon,
  RefreshCw,
  Settings2,
  Sun,
  UtensilsCrossed,
  Users,
  MonitorSmartphone,
  MessageCircle,
} from "lucide-react";
import type { AdminBundle } from "@/lib/admin-types";
import { adminGetAllAction } from "@/app/admin-actions";
import { useApp } from "@/store/app-store";
import type { AdminOrder } from "@/lib/admin-types";
import { useOrderAlerts } from "@/components/admin/useOrderAlerts";

// each tab is downloaded when it is first opened
const loading = () => <div className="h-64 animate-pulse rounded-3xl bg-ink/5" />;
const OverviewTab = dynamic(() => import("@/components/admin/OverviewTab"), { loading });
const LiveTab = dynamic(() => import("@/components/admin/LiveTab"), { loading });
const OrdersTab = dynamic(() => import("@/components/admin/OrdersTab"), { loading });
const CustomersTab = dynamic(() => import("@/components/admin/CustomersTab"), { loading });
const MenuTab = dynamic(() => import("@/components/admin/MenuTab"), { loading });
const OpsTab = dynamic(() => import("@/components/admin/OpsTab"), { loading });
const FrontendTab = dynamic(() => import("@/components/admin/FrontendTab"), { loading });
const ReviewsTab = dynamic(() => import("@/components/admin/ReviewsTab"), { loading });
const AuditTab = dynamic(() => import("@/components/admin/AuditTab"), { loading });

type TabKey = "live" | "audit" | "overview" | "orders" | "customers" | "menu" | "frontend" | "ops" | "reviews";

const TABS: { key: TabKey; labelAr: string; labelEn: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", labelAr: "نظرة عامة", labelEn: "Overview", icon: LayoutDashboard },
  { key: "live", labelAr: "شاشة الطلبات", labelEn: "Live orders", icon: ChefHat },
  { key: "orders", labelAr: "أرشيف الطلبات", labelEn: "Orders", icon: ListOrdered },
  { key: "customers", labelAr: "العملاء CRM", labelEn: "Customers", icon: Users },
  { key: "menu", labelAr: "إدارة وماسح المنيو", labelEn: "Menu & AI Scanner", icon: UtensilsCrossed },
  { key: "frontend", labelAr: "إعدادات الواجهة والسلايدر", labelEn: "Site & Hero Slider", icon: MonitorSmartphone },
  { key: "ops", labelAr: "المناطق والإعلانات", labelEn: "Zones & Promo", icon: Settings2 },
  { key: "reviews", labelAr: "طلب تقييم العملاء", labelEn: "Review requests", icon: MessageCircle },
  { key: "audit", labelAr: "سجل التعديلات", labelEn: "Change log", icon: History },
];

/** A WhatsApp order link (?order=…) opens the archive on that order; a notification (?live=1) opens the live screen. */
const openingTab = (q: URLSearchParams): TabKey => (q.get("order") ? "orders" : q.get("live") ? "live" : "overview");

export interface TabProps {
  data: AdminBundle;
  refresh: () => Promise<void> | void;
  /** update one order on the screen without loading the whole dashboard again */
  patchOrder: (id: string, patch: Partial<AdminOrder>) => void;
}

export default function AdminShell({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<TabKey>(() =>
    typeof window === "undefined" ? "overview" : openingTab(new URLSearchParams(window.location.search)),
  );
  const [data, setData] = useState<AdminBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [imgError, setImgError] = useState(false);
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);

  const alerts = useOrderAlerts();
  // tapping a notification while the dashboard is already open
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const heard = (e: MessageEvent) => e.data?.type === "open-live" && setTab("live");
    navigator.serviceWorker.addEventListener("message", heard);
    return () => navigator.serviceWorker.removeEventListener("message", heard);
  }, []);
  const patchOrder = useCallback((id: string, patch: Partial<AdminOrder>) => {
    setData((d) => (d ? { ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) } : d));
  }, []);

  // orders seen on the live screen also join the archive and the report, without loading the dashboard again
  const mergeOrders = useCallback((list: AdminOrder[]) => {
    setData((d) => {
      if (!d) return d;
      const known = new Map(d.orders.map((o) => [o.id, o]));
      for (const o of list) known.set(o.id, { ...known.get(o.id), ...o });
      return { ...d, orders: [...known.values()].sort((a, b) => Number(b.id) - Number(a.id)) };
    });
  }, []);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const bundle = await adminGetAllAction();
      if (!bundle || bundle.success === false) {
        setError(("error" in bundle && bundle.error) || "فشل تحميل بيانات لوحة التحكم.");
      } else {
        setData(bundle as unknown as AdminBundle);
        setError(null);
      }
    } catch {
      setError("تعذر الاتصال بالسيرفر. جرّب مرة أخرى.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isStaff = (data as any)?.role === "staff";
  const staffPerms: string[] = (data as any)?.perms ?? [];
  const visibleTabs = isStaff ? TABS.filter((t) => t.key === "orders" || t.key === "live" || staffPerms.includes(t.key)) : TABS;
  useEffect(() => {
    if (isStaff && !visibleTabs.some((t) => t.key === tab)) setTab("live");
  }, [isStaff, tab, visibleTabs]);

  const currentLogo =
    (data as any)?.frontend?.logoUrl ||
    (data as any)?.frontend?.logo_url ||
    (data as any)?.settings?.logo_url;

  return (
    <div className="min-h-svh text-ink">
      {/* Top bar */}
      <header className="sticky top-0 z-40 px-3 pt-3 md:px-6">
        <div className="glass-strong mx-auto flex max-w-[1500px] items-center justify-between gap-3 rounded-full px-3 py-2 md:px-4">
          <div className="flex items-center gap-3">
            {currentLogo && !imgError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentLogo}
                alt="Broast El-Assad"
                onError={() => setImgError(true)}
                className="size-10 rounded-full bg-white object-cover ring-1 ring-brand-500/30"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/img/lion-orange.webp" alt="" className="size-10 rounded-full bg-white p-1.5 ring-1 ring-brand-500/30" />
            )}
            <div className="leading-tight">
              <p className="text-sm font-extrabold">غرفة التحكم</p>
              <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-brand-600">Broast El-Assad</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {(alerts.waiting > 0 || alerts.offline) && (
              <button onClick={() => setTab("live")} className="flex animate-pulse items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white">
                <BellRing className="size-4" /> {alerts.offline ? "التنبيهات فصلت" : `${alerts.waiting} طلب مستني`}
              </button>
            )}
            <button onClick={load} className="icon-btn" aria-label="تحديث" title="تحديث">
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} strokeWidth={1.75} />
            </button>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="icon-btn"
              aria-label="تبديل المظهر"
            >
              {theme === "dark" ? <Sun className="size-4" strokeWidth={1.75} /> : <Moon className="size-4" strokeWidth={1.75} />}
            </button>
            <Link href="/" className="icon-btn !w-auto gap-1.5 px-3.5 text-xs font-bold">
              <ArrowUpRight className="size-3.5" /> الموقع
            </Link>
            <button onClick={onLogout} className="icon-btn !w-auto gap-1.5 px-3.5 text-xs font-bold text-red-600 dark:text-red-400">
              <LogOut className="size-3.5" /> خروج
            </button>
          </div>
        </div>

        {/* mobile tabs */}
        <nav className="no-scrollbar mx-auto mt-2 flex max-w-[1500px] gap-1.5 overflow-x-auto pb-1 md:hidden">
          {visibleTabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                tab === t.key ? "btn-primary" : "glass text-ink-2"
              }`}
            >
              <t.icon className="size-3.5" strokeWidth={1.9} />
              {t.labelAr}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1500px] gap-6 px-3 py-5 md:px-6">
        {/* Sidebar */}
        <aside className="glass sticky top-24 hidden h-fit w-64 shrink-0 flex-col gap-1 rounded-[2rem] p-2.5 md:flex">
          {visibleTabs.map((tItem) => (
            <button
              key={tItem.key}
              onClick={() => setTab(tItem.key)}
              className={`flex items-center gap-3 rounded-full px-4 py-3 text-start text-sm font-bold transition cursor-pointer ${
                tab === tItem.key
                  ? "bg-gradient-to-b from-brand-400 to-brand-600 text-white shadow-[0_8px_20px_-6px_rgba(255,106,0,0.6)]"
                  : "text-ink-2 hover:bg-brand-500/10 hover:text-brand-700"
              }`}
            >
              <tItem.icon className="size-[18px] shrink-0" strokeWidth={1.75} />
              <span className="leading-tight">
                {tItem.labelAr}
                <span className="block text-[10px] font-semibold opacity-60">{tItem.labelEn}</span>
              </span>
            </button>
          ))}
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 pb-20 md:pb-6">
          {error && (
            <div className="glass mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-red-500/40 p-4 text-sm font-bold text-red-600 dark:text-red-400">
              <span className="break-words">{error}</span>
              <button onClick={load} className="btn btn-glass btn-sm">إعادة المحاولة</button>
            </div>
          )}
          {data && tab !== "live" && !alerts.on && (alerts.push === "off" || alerts.push === "install") && (
            <button onClick={() => {
                // the live screen shows how it went, and the steps for an iPhone
                setTab("live");
                if (alerts.push === "off") void alerts.toggle();
              }} className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-orange-600 p-4 text-start text-white">
              <BellRing className="size-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold">فعّل إشعارات الطلبات على الجهاز ده</span>
                <span className="block text-xs font-semibold opacity-90">أي طلب جديد يوصلك في ساعتها حتى والموقع مقفول.</span>
              </span>
            </button>
          )}
          {!data && !error && (
            <div className="grid place-items-center gap-4 py-32">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/lion-orange.webp" alt="" className="size-20 animate-pulse object-contain" />
              <p className="text-sm font-bold text-ink-2">جاري تجهيز غرفة التحكم...</p>
            </div>
          )}
          {data && (
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
                {tab === "overview" && <OverviewTab data={data} />}
                {tab === "live" && <LiveTab alerts={alerts} onChange={patchOrder} onLoaded={mergeOrders} />}
                {tab === "orders" && <OrdersTab data={data} refresh={load} patchOrder={patchOrder} />}
                {tab === "customers" && <CustomersTab data={data} />}
                {tab === "menu" && <MenuTab bundle={data} onReload={load} />}
                {tab === "frontend" && <FrontendTab data={data} refresh={load} />}
                {tab === "ops" && <OpsTab bundle={data} onReload={load} />}
                {tab === "reviews" && <ReviewsTab />}
                {tab === "audit" && <AuditTab />}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>
    </div>
  );
}
