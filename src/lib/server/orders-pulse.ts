import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { isAwaiting } from "@/db/order-sql";

/**
 * "Has anything changed in the orders?" The answer sits in the server cache and is only worked out again after an order
 * is placed or updated, so the order screens can ask every few seconds without the database being touched.
 */
export const readOrdersPulse = unstable_cache(
  async () => {
    const [r] = await db
      .select({
        last: sql<number>`coalesce(max(${orders.id}), 0)::int`,
        /** seconds since each order still waiting for its WhatsApp message was placed */
        ages: sql<number[]>`coalesce(json_agg(extract(epoch from now() - ${orders.createdAt})::int) filter (where ${isAwaiting}), '[]'::json)`,
        waiting: sql<number>`(count(*) filter (where ${orders.status} = 'pending'))::int`,
      })
      .from(orders)
      .where(sql`${orders.createdAt} > now() - interval '24 hours' or ${orders.status} = 'pending'`);
    const now = Date.now();
    // sent as times, not a count: they run out after an hour and this answer may be cached longer
    return { v: now, last: r.last, waiting: r.waiting, awaiting: r.ages.map((s) => now - s * 1000) };
  },
  ["orders-pulse-v3"],
  { tags: ["orders"], revalidate: 86400 },
);

/** Call after any change to an order. */
export function ordersChanged() {
  revalidateTag("orders", { expire: 0 });
}
