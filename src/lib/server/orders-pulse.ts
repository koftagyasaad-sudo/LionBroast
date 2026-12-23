import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";

/**
 * "Has anything changed in the orders?" The answer sits in the server cache and is only worked out again after an order
 * is placed or updated, so the order screens can ask every few seconds without the database being touched.
 */
export const readOrdersPulse = unstable_cache(
  async () => {
    const [r] = await db
      .select({
        last: sql<number>`coalesce(max(${orders.id}), 0)::int`,
        waiting: sql<number>`(count(*) filter (where ${orders.status} = 'pending'))::int`,
      })
      .from(orders)
      .where(sql`${orders.createdAt} > now() - interval '24 hours'`);
    return { v: Date.now(), last: r.last, waiting: r.waiting };
  },
  ["orders-pulse-v1"],
  { tags: ["orders"], revalidate: 86400 },
);

/** Call after any change to an order. */
export function ordersChanged() {
  revalidateTag("orders", { expire: 0 });
}
