import "server-only";

import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import type { StaffAccount } from "@/lib/auth";
import { cleanPerms } from "@/lib/staff-perms";

const KEY = "staff_accounts";
/** old sha256 hex, or the new "scrypt$<salt>$<hash>" */
const STAFF_HASH = /^([a-f0-9]{64}|scrypt\$[a-f0-9]{32}\$[a-f0-9]{64})$/;
const LEGACY = "staff_passcode_hash";
/** Never sent to pages or the dashboard, never writable from the dashboard. */
export const HIDDEN_SETTING_KEYS = new Set([KEY, LEGACY, "__schema_version"]);

/** All orders-staff accounts (the old single staff passcode shows up as one account). */
export async function readStaffAccounts(): Promise<StaffAccount[]> {
  try {
    const rows = await db.select().from(settings).where(inArray(settings.key, [KEY, LEGACY]));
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
    return list;
  } catch {
    return [];
  }
}

/** Persists the list (and retires the legacy single-passcode key). */
export async function writeStaffAccounts(list: StaffAccount[]): Promise<void> {
  await db.insert(settings).values({ key: KEY, value: JSON.stringify(list) }).onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(list) } });
  await db.delete(settings).where(eq(settings.key, LEGACY));
}
