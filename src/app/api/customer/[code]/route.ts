import { NextRequest, NextResponse } from "next/server";
import { getPassData } from "@/db/queries";
import { rateLimitIp } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Public loyalty-card lookup. Rate limited, and returns only non-sensitive
// fields (the phone number is masked by getPassData).
export async function GET(_request: NextRequest, props: { params: Promise<{ code: string }> }) {
  try {
    if (!(await rateLimitIp("api-customer", 30, 10 * 60 * 1000))) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { code } = await props.params;
    if (!code || code.length > 40) {
      return NextResponse.json({ error: "Customer pass code required" }, { status: 400 });
    }

    const passData = await getPassData(decodeURIComponent(code));
    if (!passData) {
      return NextResponse.json({ error: "Customer pass not found" }, { status: 404 });
    }

    return NextResponse.json(passData, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("customer route error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
