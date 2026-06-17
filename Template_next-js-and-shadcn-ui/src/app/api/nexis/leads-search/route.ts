import { NextResponse } from "next/server";

import { searchNexisLeads } from "@/lib/nexis/lead-search";
import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";

  const load = await loadNexisLeadsForDashboard();
  const results = searchNexisLeads(load.leads, q);

  return NextResponse.json({ results });
}
