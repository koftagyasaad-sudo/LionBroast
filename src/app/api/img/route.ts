import { NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { menuItems } from "@/db/schema";
import { isDataImage, settingImageRefs } from "@/lib/image-urls";
import { readItemsLight, readSettingImage, readSettingsLight } from "@/db/light";
import { IMAGE_WIDTHS } from "@/lib/img-width";

export const dynamic = "force-dynamic";

/**
 * Every image that exists right now: "i|<item id>" / "s|<setting>|<path>" → its version. Kept in the server cache until
 * the dashboard saves, so a made-up address is answered without touching the database (each image is 100s of KB there).
 */
const readVersions = unstable_cache(
  async () => {
    const [items, settings] = await Promise.all([readItemsLight(), readSettingsLight()]);
    const out: Record<string, string> = {};
    const take = (url: string | null | undefined) => {
      const q = url?.startsWith("/api/img?") ? new URLSearchParams(url.slice(9)) : null;
      if (q) out[q.get("t") === "i" ? `i|${q.get("id")}` : `s|${q.get("k")}|${q.get("p") ?? ""}`] = q.get("v") ?? "";
    };
    for (const i of items) take(i.imageUrl);
    for (const s of settings) for (const r of settingImageRefs(s.value)) take(r.ref);
    // the timed offer numbers its picture itself
    try {
      const v = JSON.parse(settings.find((s) => s.key === "timed_offer")?.value ?? "{}").imageV;
      if (Number(v) > 0) out["s|timed_offer_image|"] = String(Number(v));
    } catch {}
    return out;
  },
  ["img-versions-v1"],
  { tags: ["site"], revalidate: 86400 },
);

const plain = (status: number, text: string) => new NextResponse(text, { status, headers: { "Cache-Control": "no-store" } });

/** WebP at the requested width. Falls back to the original picture if anything goes wrong. */
async function shrink(body: Buffer, width: number): Promise<Buffer | null> {
  try {
    const sharp = (await import("sharp")).default;
    return await sharp(body, { limitInputPixels: 60_000_000 }).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
  } catch (e) {
    console.error("image resize:", e instanceof Error ? e.message : e);
    return null;
  }
}

// Serves images that are stored as data URLs in the database as real, long-cached image files.
// The `v` query value changes whenever the image changes, so the URL can be cached "forever".
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const t = sp.get("t");
  const id = sp.get("id") ?? "";
  const key = sp.get("k") ?? "";
  const path = sp.get("p") ?? "";
  const w = Number(sp.get("w") ?? 0);
  if (t === "i" ? !id || id.length > 100 : t !== "s" || !/^[\w-]{1,100}$/.test(key) || path.length > 100 || !/^[\w.-]*$/.test(path)) return plain(404, "Not found");
  if (w && !(IMAGE_WIDTHS as readonly number[]).includes(w)) return plain(404, "Not found");

  let dataUrl: string | null = null;
  try {
    const version = (await readVersions())[t === "i" ? `i|${id}` : `s|${key}|${path}`];
    if (!version) return plain(404, "Not found");
    // One address per picture: an old version, an extra parameter or another spelling is sent to the real one
    // (which the CDN already has), instead of pulling the picture out of the database again.
    const search =
      (t === "i" ? `?t=i&id=${encodeURIComponent(id)}` : `?t=s&k=${encodeURIComponent(key)}${path ? `&p=${encodeURIComponent(path)}` : ""}`) + `&v=${version}${w ? `&w=${w}` : ""}`;
    if (request.nextUrl.search !== search) return new NextResponse(null, { status: 307, headers: { Location: `/api/img${search}`, "Cache-Control": "no-store" } });

    if (t === "i") {
      const rows = await db.select({ imageUrl: menuItems.imageUrl }).from(menuItems).where(eq(menuItems.id, id)).limit(1);
      const v = rows[0]?.imageUrl;
      dataUrl = isDataImage(v) ? v : null;
    } else {
      // only the one image leaves the database, not the whole setting (all hero slides together are several MB)
      dataUrl = await readSettingImage(key, path);
    }
  } catch {
    return plain(500, "Error");
  }
  if (!dataUrl) return plain(404, "Not found");

  const m = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([\s\S]*)$/i.exec(dataUrl);
  if (!m) return plain(404, "Not found");
  let body: Buffer = Buffer.from(m[2], "base64");
  let type = m[1].toLowerCase().replace("jpg", "jpeg");
  if (w && type !== "image/gif") {
    const small = await shrink(body, w);
    if (small && small.length < body.length) {
      body = small;
      type = "image/webp";
    }
  }
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(body.length),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
