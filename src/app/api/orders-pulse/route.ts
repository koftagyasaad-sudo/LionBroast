import { NextResponse } from "next/server";
import { quickSession } from "@/lib/staff";
import { readOrdersPulse } from "@/lib/server/orders-pulse";

export const dynamic = "force-dynamic";

/** Asked every 20 s by order screens that switched alerts on. Signed-in staff only; answered from the cache, not the database. */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    if (!(await quickSession())) return NextResponse.json({ ok: false }, { status: 401, headers });
    return NextResponse.json({ ok: true, ...(await readOrdersPulse()) }, { headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500, headers });
  }
}
