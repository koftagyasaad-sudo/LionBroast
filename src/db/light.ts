import { notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { menuItems, settings } from "@/db/schema";
import { itemImageFromMeta, lightSettingValue } from "@/lib/image-urls";
import { HIDDEN_SETTING_KEYS } from "@/lib/staff";

/**
 * Reads that never pull image bytes out of the database.
 *
 * Images uploaded from the dashboard live in the DB as base64 text (hundreds of KB each). Selecting whole rows
 * moved all of that over the network on every page build / dashboard load, which used up the monthly
 * network-transfer allowance. Here the database itself cuts the images out (and hashes them for the cache
 * URL), so only the small text parts travel. The images are read once by /api/img and then cached by the CDN.
 */

/** menu_items columns without the image data (imageUrl = external/static URL only, imageVer = hash when the image is in the DB). */
export const itemLightCols = {
  id: menuItems.id,
  categoryId: menuItems.categoryId,
  nameAr: menuItems.nameAr,
  nameEn: menuItems.nameEn,
  descriptionAr: menuItems.descriptionAr,
  descriptionEn: menuItems.descriptionEn,
  price: menuItems.price,
  badge: menuItems.badge,
  sortOrder: menuItems.sortOrder,
  isAvailable: menuItems.isAvailable,
  sizes: menuItems.sizes,
  plainImage: sql<string | null>`case when ${menuItems.imageUrl} like 'data:image/%' then null else ${menuItems.imageUrl} end`.as("plain_image"),
  imageVer: sql<string | null>`case when ${menuItems.imageUrl} like 'data:image/%' then substr(md5(${menuItems.imageUrl}), 1, 10) else null end`.as("image_ver"),
};

type LightItemRow = {
  id: string;
  plainImage: string | null;
  imageVer: string | null;
};

/** Light rows → normal menu_items-shaped rows (imageUrl is a short URL, never raw image data). */
export function finishItemRows<T extends LightItemRow>(rows: T[]) {
  return rows.map(({ plainImage, imageVer, ...rest }) => ({
    ...rest,
    imageUrl: itemImageFromMeta(String(rest.id), plainImage, imageVer),
  }));
}

export async function readItemsLight() {
  const rows = await db.select(itemLightCols).from(menuItems).orderBy(menuItems.sortOrder);
  return finishItemRows(rows);
}

/**
 * All public settings; embedded images are cut out in SQL and replaced by short /api/img URLs.
 * Private keys (staff passcode hashes) are never read here: these rows end up in public pages.
 */
export async function readSettingsLight(): Promise<{ key: string; value: string }[]> {
  const rows = await db
    .select({
      key: settings.key,
      value: sql<string>`regexp_replace(${settings.value}, ${'data:image/[^"]*'}, '__IMG__', 'g')`.as("light_value"),
      ver: sql<string | null>`case when position('data:image/' in ${settings.value}) > 0 then substr(md5(${settings.value}), 1, 10) else null end`.as("img_ver"),
    })
    .from(settings)
    .where(notInArray(settings.key, [...HIDDEN_SETTING_KEYS]));
  return rows.map((r) => ({ key: r.key, value: lightSettingValue(r.key, r.value, r.ver) }));
}
