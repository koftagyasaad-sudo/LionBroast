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

/** Marker the database puts where an image used to be, followed by that image's 10-char hash (see readSettingsLight). */
export const IMG_PLACEHOLDER = "__IMG__";
const TOKEN = /^__IMG__([0-9a-f]{10})$/;

function walkLight(key: string, node: unknown, path: string[]): unknown {
  if (typeof node === "string") {
    const m = TOKEN.exec(node);
    return m ? settingImageUrlV(key, path.join("."), m[1]) : node;
  }
  if (Array.isArray(node)) return node.map((n, i) => walkLight(key, n, [...path, String(i)]));
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) out[k] = walkLight(key, v, [...path, k]);
    return out;
  }
  return node;
}

/** A setting value read with the images already cut out by the database → the same value with short /api/img URLs. */
export function lightSettingValue(key: string, value: string): string {
  const raw = String(value ?? "");
  if (!raw.includes(IMG_PLACEHOLDER)) return raw;
  const whole = TOKEN.exec(raw);
  if (whole) return settingImageUrlV(key, "", whole[1]);
  if (raw.startsWith("{") || raw.startsWith("[")) {
    try {
      return JSON.stringify(walkLight(key, JSON.parse(raw), []));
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
 * The dashboard edits short image URLs instead of the raw images. Before a value is saved, each URL is put
 * back to its original image — inside the database (see writeSettings), so the images never travel.
 */
export function settingImageRefs(value: string): { ref: string; key: string; path: string }[] {
  if (!value.includes("/api/img?t=s&k=")) return [];
  const seen = new Set<string>();
  const out: { ref: string; key: string; path: string }[] = [];
  for (const m of value.matchAll(SETTING_REF)) {
    if (seen.has(m[0])) continue;
    seen.add(m[0]);
    out.push({ ref: m[0], key: m[1], path: decodeURIComponent(m[2] || "") });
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

