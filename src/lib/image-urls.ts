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

function settingImageUrl(key: string, path: string, dataUrl: string): string {
  const p = path ? `&p=${encodeURIComponent(path)}` : "";
  return `/api/img?t=s&k=${encodeURIComponent(key)}${p}&v=${version(dataUrl)}`;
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
