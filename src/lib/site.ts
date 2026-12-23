/** The public address, for share previews, the sitemap and links in messages. Set NEXT_PUBLIC_BASE_URL when a custom domain is connected. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_BASE_URL || (vercel ? `https://${vercel}` : "https://lionbroast.vercel.app")).replace(/\/+$/, "");
