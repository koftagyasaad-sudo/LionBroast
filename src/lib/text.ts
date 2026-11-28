/**
 * Removes emoji / pictographs from text. Menu names, promo lines and slider
 * copy are typed in the admin panel and often contain emoji; the storefront
 * uses refined line icons instead, so emoji are stripped at render time.
 */
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function stripEmoji(input: unknown): string {
  return String(input ?? "")
    .replace(EMOJI, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
