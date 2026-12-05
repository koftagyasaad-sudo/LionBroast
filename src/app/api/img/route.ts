import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { menuItems, settings } from "@/db/schema";
import { isDataImage, pickSettingImage } from "@/lib/image-urls";

export const dynamic = "force-dynamic";

// Serves images that are stored as data URLs in the database as real, long-cached image files.
// The `v` query value changes whenever the image changes, so the URL can be cached "forever".
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const t = sp.get("t");
  const notFound = () => new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  let dataUrl: string | null = null;
  try {
    if (t === "i") {
      const id = sp.get("id") || "";
      if (!id || id.length > 100) return notFound();
      const rows = await db.select({ imageUrl: menuItems.imageUrl }).from(menuItems).where(eq(menuItems.id, id)).limit(1);
      const v = rows[0]?.imageUrl;
      dataUrl = isDataImage(v) ? v : null;
    } else if (t === "s") {
      const key = sp.get("k") || "";
      const path = sp.get("p") || "";
      if (!key || key.length > 100 || path.length > 100 || !/^[\w.\-]*$/.test(path)) return notFound();
      const rows = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).limit(1);
      dataUrl = rows[0] ? pickSettingImage(rows[0].value, path) : null;
    }
  } catch {
    return new NextResponse("Error", { status: 500, headers: { "Cache-Control": "no-store" } });
  }
  if (!dataUrl) return notFound();

  const m = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([\s\S]*)$/i.exec(dataUrl);
  if (!m) return notFound();
  const body = Buffer.from(m[2], "base64");
  return new NextResponse(body, {
    headers: {
      "Content-Type": m[1].toLowerCase().replace("jpg", "jpeg"),
      "Content-Length": String(body.length),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
