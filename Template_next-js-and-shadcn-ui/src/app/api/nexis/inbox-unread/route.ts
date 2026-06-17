import { NextResponse } from "next/server";

import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const load = await loadNexisLeadsForDashboard();
  const threads = load.inboxThreads.map((thread) => ({
    leadId: thread.leadId,
    messageId: thread.messageId,
    emailUnread: thread.emailUnread,
  }));

  return NextResponse.json({ threads });
}
