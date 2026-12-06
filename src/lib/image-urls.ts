import { createHash } from "node:crypto";

/**
 * Images uploaded from the dashboard are stored in the database as base64 data URLs.
 * Embedding them in the page makes every page several MB. The storefront swaps them
 * for short URLs served (and cached for a year) by /api/img instead.
 * Server-only. Never use this on data that is sent back to the dashboard for editing.
 */
const DATA_IMG = /^data:image\/(png|jpe?g|webp|gif);base64,/i;

export function isDataImage(v: unknown): v is string {
  return typeof v === "string" && DATA_IMG.test(v);
}

function version(dataUrl: string): string {
  return createHash("md5").update(dataUrl).digest("hex").slice(0, 10);
}

/** Menu item image: data URL → /api/img?t=i&id=…; any other value is returned unchanged. */
export function itemImageUrl(id: string, image: string | null | undefined): string | undefined {
  if (!image) return undefined;
  if (!isDataImage(image)) return image;
  return `/api/img?t=i&id=${encodeURIComponent(id)}&v=${version(image)}`;
}

export function settingImageUrlV(key: string, path: string, ver: string): string {
  const p = path ? `&p=${encodeURIComponent(path)}` : "";
  return `/api/img?t=s&k=${encodeURIComponent(key)}${p}&v=${ver}`;
}

function settingImageUrl(key: string, path: string, dataUrl: string): string {
  return settingImageUrlV(key, path, version(dataUrl));
}

/** Placeholder the database puts where an image used to be (see readSettingsLight). */
export const IMG_PLACEHOLDER = "__IMG__";

function walkLight(key: string, node: unknown, path: string[], ver: string): unknown {
  if (node === IMG_PLACEHOLDER) return settingImageUrlV(key, path.join("."), ver);
  if (Array.isArray(node)) return node.map((n, i) => walkLight(key, n, [...path, String(i)], ver));
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) out[k] = walkLight(key, v, [...path, k], ver);
    return out;
  }
  return node;
}

/**
 * A setting value read with the images already cut out by the database (they are "__IMG__")
 * → the same value with short /api/img URLs where the images were. `ver` is null when the row had no image.
 */
export function lightSettingValue(key: string, value: string, ver: string | null): string {
  const raw = String(value ?? "");
  if (!ver) return raw;
  if (raw === IMG_PLACEHOLDER) return settingImageUrlV(key, "", ver);
  if (raw.startsWith("{") || raw.startsWith("[")) {
    try {
      return JSON.stringify(walkLight(key, JSON.parse(raw), [], ver));
    } catch {
      return raw;
    }
  }
  return raw;
}

/** Menu item image from the light query: external/static URL, or a short /api/img URL when the image lives in the DB. */
export function itemImageFromMeta(id: string, plain: string | null | undefined, ver: string | null | undefined): string | null {
  if (ver) return `/api/img?t=i&id=${encodeURIComponent(id)}&v=${ver}`;
  return plain || null;
}

const ITEM_REF = /^\/api\/img\?t=i&id=/;
/** True when the dashboard sent back one of our own short image URLs (= "image unchanged"). */
export function isOwnItemImageRef(v: unknown): boolean {
  return typeof v === "string" && ITEM_REF.test(v);
}

const SETTING_REF = /\/api\/img\?t=s&k=([\w\-]+)(?:&p=([\w.%\-]*))?&v=[\w]+/g;
/**
 * The dashboard now edits short image URLs instead of the raw images. Before a value is saved, put the
 * original images back (looked up from what is currently stored) so a URL is never written over an image.
 */
export async function restoreSettingImages(value: string, load: (key: string) => Promise<string | null>): Promise<string> {
  if (!value.includes("/api/img?t=s&k=")) return value;
  const cache = new Map<string, string | null>();
  const matches = [...value.matchAll(SETTING_REF)];
  let out = value;
  for (const m of matches) {
    const key = m[1];
    const path = decodeURIComponent(m[2] || "");
    if (!cache.has(key)) cache.set(key, await load(key));
    const stored = cache.get(key);
    const data = stored ? pickSettingImage(stored, path) : null;
    out = out.split(m[0]).join(data ?? "");
  }
  return out;
}

function walk(key: string, node: unknown, path: string[]): unknown {
  if (isDataImage(node)) return settingImageUrl(key, path.join("."), node);
  if (Array.isArray(node)) return node.map((n, i) => walk(key, n, [...path, String(i)]));
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) out[k] = walk(key, v, [...path, k]);
    return out;
  }
  return node;
}

/** Raw stored setting value (string) → same value with any embedded data-URL images replaced by URLs. */
export function externalizeSettingValue(key: string, value: string): string {
  const raw = String(value ?? "");
  if (!raw.includes("data:image")) return raw;
  if (DATA_IMG.test(raw)) return settingImageUrl(key, "", raw);
  if (raw.startsWith("{") || raw.startsWith("[")) {
    try {
      return JSON.stringify(walk(key, JSON.parse(raw), []));
    } catch {
      return raw;
    }
  }
  return raw;
}

/** Reads the data URL at `path` ("0.image") inside a stored setting value. */
export function pickSettingImage(value: string, path: string): string | null {
  if (!path) return isDataImage(value) ? value : null;
  try {
    let node: any = JSON.parse(value);
    for (const part of path.split(".")) {
      if (node == null) return null;
      node = node[part];
    }
    return isDataImage(node) ? node : null;
  } catch {
    return null;
  }
}
