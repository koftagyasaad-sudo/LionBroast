import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getSession, UnauthorizedError, type RevokedSession, type StaffAccount } from "@/lib/auth";
import { cleanPerms } from "@/lib/staff-perms";

const KEY = "staff_accounts";
/** old sha256 hex, or the new "scrypt$<salt>$<hash>" */
const STAFF_HASH = /^([a-f0-9]{64}|scrypt\$[a-f0-9]{32}\$[a-f0-9]{64})$/;
const LEGACY = "staff_passcode_hash";
const REVOKED = "revoked_sessions";
/** Never sent to pages or the dashboard, never writable from the dashboard. */
export const HIDDEN_SETTING_KEYS = new Set([KEY, LEGACY, REVOKED, "__schema_version"]);

function parseRevoked(raw: string | undefined): RevokedSession[] {
  try {
    const arr = JSON.parse(raw || "[]");
    const now = Math.floor(Date.now() / 1000);
    return Array.isArray(arr) ? arr.filter((r) => typeof r?.s === "string" && Number(r?.e) > now) : [];
  } catch {
    return [];
  }
}

/** All orders-staff accounts (the old single staff passcode shows up as one account). */
export async function readStaffAccounts(): Promise<StaffAccount[]> {
  return (await readAuthState()).staff;
}

/** Staff accounts + logged-out sessions, in one small query. */
export async function readAuthState(): Promise<{ staff: StaffAccount[]; revoked: RevokedSession[] }> {
  try {
    const rows = await db.select().from(settings).where(inArray(settings.key, [KEY, LEGACY, REVOKED]));
    const list: StaffAccount[] = [];
    const raw = rows.find((r) => r.key === KEY)?.value;
    if (raw) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          for (const a of arr) {
            if (a && typeof a.id === "string" && typeof a.hash === "string" && STAFF_HASH.test(a.hash)) {
              list.push({ id: a.id, name: String(a.name || "موظف").slice(0, 40), hash: a.hash, perms: cleanPerms(a.perms) });
            }
          }
        }
      } catch {}
    }
    const legacy = rows.find((r) => r.key === LEGACY)?.value?.trim();
    if (legacy && /^[a-f0-9]{64}$/.test(legacy) && !list.some((a) => a.id === "legacy")) {
      list.push({ id: "legacy", name: "موظف الطلبات", hash: legacy });
    }
    return { staff: list, revoked: parseRevoked(rows.find((r) => r.key === REVOKED)?.value) };
  } catch {
    return { staff: [], revoked: [] };
  }
}

/** Persists the list (and retires the legacy single-passcode key). */
export async function writeStaffAccounts(list: StaffAccount[]): Promise<void> {
  await db.insert(settings).values({ key: KEY, value: JSON.stringify(list) }).onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(list) } });
  await db.delete(settings).where(eq(settings.key, LEGACY));
  revalidateTag("auth", { expire: 0 });
}

/** The signed-in owner / staff member behind this request, or null. */
export async function currentSession() {
  const { staff, revoked } = await readAuthState();
  return getSession(staff, revoked);
}

/** Throws UnauthorizedError unless the request carries a valid owner session. */
export async function requireAdmin(): Promise<void> {
  if ((await currentSession())?.role !== "admin") throw new UnauthorizedError();
}

export async function revokeSession(entry: RevokedSession): Promise<void> {
  const { revoked } = await readAuthState();
  const value = JSON.stringify([...revoked, entry].slice(-200));
  await db.insert(settings).values({ key: REVOKED, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  revalidateTag("auth", { expire: 0 });
}

/** What is needed to recognise a session (no full passcode hashes), cached until an account changes or someone logs out. */
const cachedAuth = unstable_cache(
  async () => {
    const { staff, revoked } = await readAuthState();
    return { staff: staff.map((a) => ({ id: a.id, name: a.name, hash: a.hash.slice(0, 16) })), revoked };
  },
  ["auth-state-v1"],
  { tags: ["auth"], revalidate: 3600 },
);

/** Same check as currentSession(), without a database read. Only for the frequent "anything new?" question. */
export async function quickSession() {
  const { staff, revoked } = await cachedAuth();
  return getSession(staff, revoked);
}

/** Staff accounts (id + start of the passcode hash) from the same cache. */
export const quickAccounts = async () => (await cachedAuth()).staff;
