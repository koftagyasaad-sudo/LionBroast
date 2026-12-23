/** Sizes /api/img can make. Few on purpose: every size is made once and then kept by the CDN. */
export const IMAGE_WIDTHS = [256, 640, 1080, 1600] as const;
export type ImageWidth = (typeof IMAGE_WIDTHS)[number];

/** The same picture, no wider than needed (only for pictures uploaded from the dashboard; others are returned as they are). */
export function imgAt(src: string | null | undefined, width: ImageWidth): string | undefined {
  if (!src) return undefined;
  if (!src.startsWith("/api/img?")) return src;
  return `${src.replace(/&w=\d+$/, "")}&w=${width}`;
}
