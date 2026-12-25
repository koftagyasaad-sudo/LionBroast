import "server-only";

import { eq, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { loginHits } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/auth";

const MAX_FAILS = 8;
const WINDOW_MIN = 15;

/**
 * Login attempts: a quick in-memory limit first (so a flood never reaches the database), then a count of wrong
 * passcodes kept in the database, which every server instance shares and a restart does not reset.
 */
export async function loginAllowed(): Promise<boolean> {
  const ip = await clientIp();
  if (!rateLimit(`admin-login:${ip}`, 10, WINDOW_MIN * 60_000)) return false;
  const [row] = await db.select().from(loginHits).where(eq(loginHits.ip, ip)).limit(1);
  return !row || row.resetAt.getTime() <= Date.now() || row.fails < MAX_FAILS;
}

export async function loginFailed(): Promise<void> {
  const ip = await clientIp();
  const until = sql`now() + make_interval(mins => ${WINDOW_MIN})`;
  await db
    .insert(loginHits)
    .values({ ip, fails: 1, resetAt: until as never })
    .onConflictDoUpdate({
      target: loginHits.ip,
      set: {
        fails: sql`case when ${loginHits.resetAt} <= now() then 1 else ${loginHits.fails} + 1 end`,
        resetAt: sql`case when ${loginHits.resetAt} <= now() then ${until} else ${loginHits.resetAt} end`,
      },
    });
}

export async function loginSucceeded(): Promise<void> {
  await db.delete(loginHits).where(or(eq(loginHits.ip, await clientIp()), lt(loginHits.resetAt, new Date())));
}
