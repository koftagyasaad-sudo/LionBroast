import "server-only";

import { sql } from "drizzle-orm";
import { orders } from "@/db/schema";
import { CONFIRM_MINUTES } from "@/lib/order-status";

const window_ = sql.raw(`interval '${CONFIRM_MINUTES} minutes'`);

/** Money in the drawer: only delivered orders count as sales. */
export const isSold = sql`${orders.status} = 'delivered'`;
/** A real order: confirmed by the restaurant and not cancelled. Order counters use this. */
export const isReal = sql`${orders.status} not in ('cancelled', 'awaiting')`;
/** Still inside the hour the customer has to send the WhatsApp message. */
export const isAwaiting = sql`(${orders.status} = 'awaiting' and ${orders.createdAt} > now() - ${window_})`;
/** Holds the first-order discount and any points it used. An unconfirmed order lets go of them by itself after the hour. */
export const holdsBenefits = sql`(${isReal} or ${isAwaiting})`;
