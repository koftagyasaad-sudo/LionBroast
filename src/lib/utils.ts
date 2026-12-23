type Lang = "ar" | "en";

export function cn(...xs: Array<string | false | null | undefined>): string {
  return xs.filter(Boolean).join(" ");
}

/** 1650 -> "1,650" with graceful zero trimming. */
export function fmtNumber(n: number): string {
  const v = Math.round(n * 100) / 100;
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function money(n: number, lang: Lang): string {
  return lang === "ar" ? `${fmtNumber(n)} ج.م` : `EGP ${fmtNumber(n)}`;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function genCustomerCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 5; i++) s += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
  return `ASD-${s}`;
}

const ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function genOrderNumber(d: Date = new Date(), rand: () => number = Math.random): string {
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  let s = "";
  for (let i = 0; i < 4; i++) s += ORDER_ALPHABET[Math.floor(rand() * ORDER_ALPHABET.length)];
  return `BA-${yy}${mm}${dd}-${s}`;
}

/** Arabic (٠١٢) and Persian (۰۱۲) digits → 012. */
export function latinDigits(raw: string): string {
  return raw.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** Any common way of writing an Egyptian mobile (+20 10…, 0020…, ٠١٠…, 10…) → 01XXXXXXXXX. Other numbers: digits only. */
export function normalizeEgyptPhone(raw: string): string {
  const p = latinDigits(String(raw ?? "")).replace(/\D/g, "");
  const m = /^(?:0020|20|0)?0?(1[0125]\d{8})$/.exec(p);
  return m ? `0${m[1]}` : p;
}

export function isEgyptMobile(raw: string): boolean {
  return /^01[0125][0-9]{8}$/.test(normalizeEgyptPhone(raw));
}

export function mapsLink(address: string, zone: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${zone}`)}`;
}

/**
 * Turns whatever was pasted as a Google Maps link into one clean, openable URL:
 * accepts a bare link, a link with text around it, a missing https://, an embed
 * <iframe> snippet, or plain place text. Arabic characters are percent-encoded.
 */
export function normalizeMapsUrl(raw: unknown): string {
  let v = String(raw ?? "").trim();
  if (!v) return "";
  const iframe = v.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
  if (iframe) v = iframe[1].replace(/&amp;/g, "&");
  const found = v.match(/https?:\/\/[^\s"'<>]+/i);
  if (found) v = found[0];
  else if (/^(www\.)?(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.|google\.[a-z.]+\/maps)/i.test(v)) v = `https://${v.replace(/\s+/g, "")}`;
  else return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v)}`;
  v = v.replace(/[)\].,;،]+$/, "");
  // Embed links can't be opened as a place: use their coordinates instead.
  if (/google\.[a-z.]+\/maps\/embed/i.test(v)) {
    const c = v.match(/!2d(-?\d+(?:\.\d+)?)!3d(-?\d+(?:\.\d+)?)/);
    if (c) return `https://www.google.com/maps/search/?api=1&query=${c[2]},${c[1]}`;
  }
  try {
    return new URL(v).toString();
  } catch {
    return v;
  }
}

/** WhatsApp needs the international form: 01xxxxxxxxx -> 201xxxxxxxxx. */
export function waNumber(number: string): string {
  let d = latinDigits(String(number || "")).replace(/[^\d]/g, "");
  if (d.startsWith("0020")) d = d.slice(2);
  if (/^01\d{9}$/.test(d)) d = "2" + d;
  return d;
}

/** Display only: 01034419424 -> "0103 441 9424", 0248813666 -> "02 4881 3666". Anything else is shown as typed. */
export function formatPhoneDisplay(raw: unknown): string {
  const original = String(raw ?? "").trim();
  let d = original.replace(/[^\d]/g, "");
  if (d.startsWith("0020")) d = "0" + d.slice(4);
  else if (/^20\d{10}$/.test(d)) d = "0" + d.slice(2);
  if (/^01\d{9}$/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  if (/^0[2-9]\d{8}$/.test(d)) return `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`;
  return original;
}

export function waLink(number: string, message?: string): string {
  const base = `https://wa.me/${waNumber(number)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function timeAgo(iso: string | Date, lang: Lang): string {
  const t = typeof iso === "string" ? new Date(iso) : iso;
  const diff = Math.max(0, Date.now() - t.getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return lang === "ar" ? "الآن" : "just now";
  if (m < 60) return lang === "ar" ? `منذ ${m} دقيقة` : `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return lang === "ar" ? `منذ ${h} ساعة` : `${h}h ago`;
  const d = Math.floor(h / 24);
  return lang === "ar" ? `منذ ${d} يوم` : `${d}d ago`;
}
