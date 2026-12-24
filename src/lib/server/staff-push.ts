import "server-only";

import { createHash } from "node:crypto";
import { and, desc, eq, inArray, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { pushKeys, pushSubs } from "@/db/schema";
import { ownerPrint } from "@/lib/auth";
import { quickAccounts } from "@/lib/staff";
import { SITE_URL } from "@/lib/site";
import { deliver, newKeys, validEndpoint, validKeys, type StoredKeys } from "@/lib/web-push";

const PER_ACCOUNT = 6;
const MAX_DEVICES = 20;

let cached: StoredKeys | null = null;
async function keys(): Promise<StoredKeys> {
  if (cached) return cached;
  const read = async () => (await db.select().from(pushKeys).where(eq(pushKeys.id, "main")).limit(1))[0];
  let row = await read();
  if (!row) {
    await db.insert(pushKeys).values({ id: "main", ...(await newKeys()) }).onConflictDoNothing();
    row = await read(); // two servers starting together keep the same pair
  }
  return (cached = { publicKey: row.publicKey, privateJwk: row.privateJwk });
}
export const pushPublicKey = async () => (await keys()).publicKey;

export interface PushOwner {
  /** "owner" or the staff account id */
  account: string;
  /** changes with the passcode, so a changed or removed account stops receiving */
  print: string;
}

export async function saveSubscription(who: PushOwner, input: { endpoint?: unknown; p256dh?: unknown; auth?: unknown; device?: unknown }) {
  if (!validEndpoint(input.endpoint)) throw new Error("المتصفح ده مش بيدعم الإشعارات");
  if (!validKeys(input.p256dh, input.auth)) throw new Error("بيانات الإشعارات ناقصة. جرّب تاني");
  const endpoint = String(input.endpoint);
  const id = createHash("sha256").update(endpoint).digest("hex");
  const values = { ...who, endpoint, p256dh: String(input.p256dh), auth: String(input.auth), device: String(input.device ?? "").slice(0, 60), createdAt: new Date() };
  await db.insert(pushSubs).values({ id, ...values }).onConflictDoUpdate({ target: pushSubs.id, set: values });
  const keep = db.select({ id: pushSubs.id }).from(pushSubs).where(eq(pushSubs.account, who.account)).orderBy(desc(pushSubs.createdAt)).limit(PER_ACCOUNT);
  await db.delete(pushSubs).where(and(eq(pushSubs.account, who.account), notInArray(pushSubs.id, keep)));
}

export async function removeSubscription(who: PushOwner, endpoint: unknown) {
  await db.delete(pushSubs).where(and(eq(pushSubs.endpoint, String(endpoint ?? "")), eq(pushSubs.account, who.account)));
}

export interface PushMessage {
  title: string;
  body: string;
  tag: string;
  /** page to open when it is tapped */
  url: string;
}

/** To every device that switched notifications on (or one account's). One small read, and nothing at all if nobody did. */
export async function pushToStaff(message: PushMessage, only?: PushOwner): Promise<number> {
  const rows = await db
    .select()
    .from(pushSubs)
    .where(only ? eq(pushSubs.account, only.account) : undefined)
    .orderBy(desc(pushSubs.createdAt))
    .limit(MAX_DEVICES);
  if (!rows.length) return 0;
  const prints = new Map<string, string>([["owner", ownerPrint()], ...(await quickAccounts()).map((a): [string, string] => [a.id, a.hash.slice(0, 16)])]);
  const live = rows.filter((r) => prints.get(r.account) === r.print);
  const { sent, gone } = await deliver(await keys(), live, { ...message, at: Date.now() }, SITE_URL);
  const drop = [...gone, ...rows.filter((r) => !live.includes(r)).map((r) => r.id)];
  if (drop.length) await db.delete(pushSubs).where(inArray(pushSubs.id, drop));
  return sent;
}
