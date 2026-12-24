import type { Metadata } from "next";
import AdminGate from "@/components/admin/AdminGate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Control Room",
  robots: { index: false },
  // installed from here, the app opens on the orders screen
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "طلبات الأسد" },
};

export default function AdminPage() {
  return (
    <div className="min-h-screen text-ink">
      <AdminGate />
    </div>
  );
}
