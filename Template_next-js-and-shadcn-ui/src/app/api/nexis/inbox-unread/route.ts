import { NextResponse } from "next/server";

import { filterFollowUpInboxThreads } from "@/lib/nexis/follow-up-queue";
import { inboxReadKey } from "@/lib/nexis/inbox-read-state";
import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const load = await loadNexisLeadsForDashboard();
  const pendingRows = filterFollowUpInboxThreads(
    load.inboxThreads.filter((thread) => thread.channel === "email"),
    load.leads,
  );

  const pendingUnreadKeys = pendingRows
    .filter((row) => {
      const lead = load.leads.find((item) => item.id === row.leadId);
      return row.emailUnread === true || lead?.emailUnread === true;
    })
    .map((row) => inboxReadKey(row.leadId, row.messageId));

  return NextResponse.json({ pendingUnreadKeys });
}
