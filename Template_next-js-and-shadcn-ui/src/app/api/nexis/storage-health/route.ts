import { NextResponse } from "next/server";

import { checkSupabaseReachable } from "@/lib/nexis/gmail-connection-store";

export const runtime = "nodejs";

export async function GET() {
  const check = await checkSupabaseReachable();
  const localFallback = process.env.NEXIS_LOCAL_GMAIL_STORE === "true" || process.env.NODE_ENV === "development";

  return NextResponse.json({
    supabaseOk: check.ok,
    supabaseError: check.error,
    localFallbackAvailable: localFallback,
    gmailCanConnect: check.ok || localFallback,
  });
}
