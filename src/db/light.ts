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

const IMG_RE = 'data:image/[^"]*';

/**
 * All public settings; embedded images are cut out in SQL and replaced by "__IMG__<hash of that image>",
 * which become short /api/img URLs. Every image gets its own hash, so changing one slide only changes
 * that slide's URL (the others stay cached).
 * Private keys (staff passcode hashes) are never read here: these rows end up in public pages.
 */
export async function readSettingsLight(): Promise<{ key: string; value: string }[]> {
  const rows = await db
    .select({
      key: settings.key,
      value: sql<string>`case when position('data:image/' in ${settings.value}) = 0 then ${settings.value} else (
        select string_agg(p.part || coalesce('__IMG__' || substr(md5(m.arr[1]), 1, 10), ''), '' order by p.i)
        from unnest(regexp_split_to_array(${settings.value}, ${IMG_RE})) with ordinality as p(part, i)
        left join regexp_matches(${settings.value}, ${"(" + IMG_RE + ")"}, 'g') with ordinality as m(arr, i) on m.i = p.i
      ) end`.as("light_value"),
    })
    .from(settings)
    .where(notInArray(settings.key, [...HIDDEN_SETTING_KEYS]));
  return rows.map((r) => ({ key: r.key, value: lightSettingValue(r.key, r.value) }));
}

/** SQL that picks one image out of a stored setting value (whole value when `path` is empty) — only that image leaves the database. */
export function settingImageSql(key: string, path: string) {
  if (!path) {
    return sql`(select case when value like 'data:image/%' then value end from settings where key = ${key})`;
  }
  return sql`(select case when left(value, 1) in ('{', '[') then value::jsonb #>> string_to_array(${path}, '.') end from settings where key = ${key})`;
}

/** One image from a setting (e.g. one hero slide), or null. */
export async function readSettingImage(key: string, path: string): Promise<string | null> {
  const res = await db.execute(sql`select ${settingImageSql(key, path)} as img`);
  const v = (res.rows?.[0] as { img?: unknown } | undefined)?.img;
  return typeof v === "string" && v.startsWith("data:image/") ? v : null;
}
