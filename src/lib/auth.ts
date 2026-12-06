import "server-only";

import { createHmac, timingSafeEqual, createHash, randomInt, randomBytes, scrypt } from "node:crypto";
import { cookies, headers } from "next/headers";

/**
 * Admin authentication.
 *
 * - The passcode lives ONLY in the ADMIN_PASSCODE environment variable (Vercel).
 *   If it is missing, admin login is disabled (fail closed).
 * - A successful login sets a signed, httpOnly, sameSite=strict cookie.
 * - Every admin server action / admin API route must call requireAdmin().
 */

const COOKIE_NAME = "ba_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function passcode(): string | null {
  const p = process.env.ADMIN_PASSCODE?.trim();
  return p && p.length >= 8 ? p : null;
}

function secretKey(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const p = passcode();
  if (!p) return null;
  // Derive a signing key from the passcode so no extra env var is strictly required.
  return createHash("sha256").update(`lion-admin-session:${p}`).digest("hex");
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

// ---------------------------------------------------------------------------
// Rate limiting (best effort, in-memory per server instance)
// ---------------------------------------------------------------------------
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip") || "unknown";
}

/** Returns true when the action is allowed, false when the limit is exceeded. */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}

export async function rateLimitIp(scope: string, max: number, windowMs: number): Promise<boolean> {
  const ip = await clientIp();
  return rateLimit(`${scope}:${ip}`, max, windowMs);
}

// ---------------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------------
export type LoginResult = { ok: true } | { ok: false; error: string };

export type AdminRole = "admin" | "staff";

/** Old (fast, unsalted) staff passcode hash. Only used to recognise accounts saved before scrypt. */
function legacyStaffHash(pass: string): string {
  return createHash("sha256").update(`lion-staff:${pass.trim()}`).digest("hex");
}

const SCRYPT = { N: 16384, r: 8, p: 1 } as const;
function scryptHex(pass: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) =>
    scrypt(pass, Buffer.from(saltHex, "hex"), 32, SCRYPT, (err, key) => (err ? reject(err) : resolve(key.toString("hex")))),
  );
}

/** Slow, salted hash stored for a staff passcode: "scrypt$<salt>$<hash>". Guessing it offline is very slow. */
export async function hashStaffPasscode(pass: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${await scryptHex(pass.trim(), salt)}`;
}

/** True when `pass` is the passcode behind a stored hash (new scrypt hashes and old sha256 ones). */
export async function verifyStaffPasscode(pass: string, stored: string): Promise<boolean> {
  const given = pass.trim();
  if (stored.startsWith("scrypt$")) {
    const [, salt, hash] = stored.split("$");
    if (!salt || !hash) return false;
    return safeEqual(await scryptHex(given, salt), hash);
  }
  return safeEqual(legacyStaffHash(given), stored);
}

export const isLegacyStaffHash = (stored: string) => !stored.startsWith("scrypt$");

export type StaffAccount = { id: string; name: string; hash: string; perms?: string[] };

export async function adminLogin(
  input: string,
  staff: StaffAccount[] = [],
  /** called once when a staff account still has an old-style hash: returns the account with the new hash */
  upgrade?: (account: StaffAccount, pass: string) => Promise<StaffAccount>,
): Promise<LoginResult & { role?: AdminRole; staffName?: string }> {
  const expected = passcode();
  const key = secretKey();
  if (!expected || !key) {
    return { ok: false, error: "لوحة التحكم غير مفعّلة: ضبط ADMIN_PASSCODE مطلوب في إعدادات Vercel." };
  }

  const ip = await clientIp();
  if (!rateLimit(`admin-login:${ip}`, 5, 15 * 60 * 1000)) {
    return { ok: false, error: "محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة." };
  }

  const given = String(input || "").trim();
  // Compare hashes so length differences do not leak through timing.
  const a = createHash("sha256").update(given).digest("hex");
  const b = createHash("sha256").update(expected).digest("hex");
  let role: AdminRole = "admin";
  let account: StaffAccount | null = null;
  if (!safeEqual(a, b)) {
    if (given.length >= 6) {
      for (const s of staff) {
        if (await verifyStaffPasscode(given, s.hash)) {
          account = s;
          break;
        }
      }
      if (account && upgrade && isLegacyStaffHash(account.hash)) {
        try {
          account = await upgrade(account, given);
        } catch {
          /* keep the old hash; login still works */
        }
      }
    }
    if (!account) {
      // Small random delay slows down automated guessing.
      await new Promise((r) => setTimeout(r, 300 + randomInt(0, 300)));
      return { ok: false, error: "رمز الدخول غير صحيح" };
    }
    role = "staff";
  }

  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  // staff sessions carry the account id + a fingerprint of its passcode, so changing/removing it logs that staff out
  const payload = account ? `${exp}~staff~${account.hash.slice(0, 16)}~${account.id}` : String(exp);
  const token = `${payload}.${sign(payload, key)}`;

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return { ok: true, role, staffName: account?.name };
}

export async function adminLogout(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

/** Reads the signed session cookie. `staff` is needed to validate staff sessions. */
export async function getSession(staff: StaffAccount[] = []): Promise<{ role: AdminRole; staff?: StaffAccount } | null> {
  const key = secretKey();
  if (!key) return null;
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  const payload = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!payload || !sig) return null;
  if (!safeEqual(sig, sign(payload, key))) return null;
  const [expStr, role, fp, id] = payload.split("~");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return null;
  if (!role) return { role: "admin" };
  if (role === "staff") {
    const acc = staff.find((s) => s.id === id && s.hash.slice(0, 16) === fp);
    if (acc) return { role: "staff", staff: acc };
  }
  return null;
}

export async function getRole(staff: StaffAccount[] = []): Promise<AdminRole | null> {
  return (await getSession(staff))?.role ?? null;
}

export async function isAdmin(): Promise<boolean> {
  return (await getRole()) === "admin";
}

export class UnauthorizedError extends Error {
  constructor() {
    super("غير مصرح. سجّل الدخول من صفحة الأدمن.");
    this.name = "UnauthorizedError";
  }
}

/** Throws UnauthorizedError unless the request carries a valid admin session. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new UnauthorizedError();
}
