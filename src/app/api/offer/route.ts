import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getPromo } from "@/db/queries";

export const dynamic = "force-dynamic";

/**
 * Public, tiny and never cached: the running timed offer (if any) plus the server clock,
 * so every visitor sees the same end time no matter what their own clock says.
 */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const rows = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, "timed_offer")).limit(1);
    const now = Date.now();
    let offer: null | { id: string; title: string; text: string; btnText: string; link: string; endsAt: number; price: number; image: string | null } = null;
    try {
      const o = rows[0] ? JSON.parse(rows[0].value) : null;
      if (o && Number(o.endsAt) > now) {
        offer = {
          id: String(o.startedAt || o.endsAt),
          title: String(o.title || ""),
          text: String(o.text || ""),
          btnText: String(o.btnText || "اطلب الآن"),
          link: String(o.link || "/menu"),
          endsAt: Number(o.endsAt),
          price: Number(o.price) > 0 ? Number(o.price) : 0,
          image: Number(o.imageV) > 0 ? `/api/img?t=s&k=timed_offer_image&v=${Number(o.imageV)}` : null,
        };
      }
    } catch {}
    const promo = await getPromo().catch(() => null);
    const promoActive = Boolean(promo && promo.enabled !== false && (promo.textAr || promo.title));
    return NextResponse.json({ offer, promo: promoActive, now }, { headers });
  } catch {
    return NextResponse.json({ offer: null, promo: false, now: Date.now() }, { headers });
  }
}
