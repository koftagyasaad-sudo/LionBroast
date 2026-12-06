import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getPromo } from "@/db/queries";

/** The stored offer + promo, kept in the shared server cache until the dashboard saves (tag "offer"). */
const readOfferData = unstable_cache(
  async () => {
    const rows = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, "timed_offer")).limit(1);
    const promo = await getPromo().catch(() => null);
    return { raw: rows[0]?.value ?? null, promo };
  },
  ["timed-offer-v1"],
  { tags: ["offer"], revalidate: 86400 },
);

export const dynamic = "force-dynamic";

/**
 * Public and tiny: the running timed offer (if any) plus the server clock, so every visitor sees the same
 * end time no matter what their own clock says. The CDN keeps one copy for 30 s so a crowd of visitors
 * (each polling every minute) costs one function call per 30 s, not one per visit, and the offer itself comes from
 * the server cache (cleared when the dashboard saves), so the database is not touched at all. The clients add the
 * response's `Age` to `now`, so the countdown stays exact even when the copy is a few seconds old.
 */
export async function GET() {
  const headers = { "Cache-Control": "public, s-maxage=30" };
  try {
    const data = await readOfferData();
    const now = Date.now();
    let offer: null | { id: string; title: string; text: string; btnText: string; link: string; endsAt: number; price: number; image: string | null } = null;
    try {
      const o = data.raw ? JSON.parse(data.raw) : null;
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
    const promo = data.promo;
    const promoActive = Boolean(promo && promo.enabled !== false && (promo.textAr || promo.title));
    return NextResponse.json({ offer, promo: promoActive, now }, { headers });
  } catch {
    return NextResponse.json({ offer: null, promo: false, now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  }
}
