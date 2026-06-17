import type { Metadata } from "next";

import { NexisFollowUpHub } from "@/components/nexis/nexis-follow-up-hub";
import { filterFollowUpInboxThreads } from "@/lib/nexis/follow-up-queue";
import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Follow-Ups",
  description: "Emails waiting for your response.",
};

const EMPTY_GMAIL_MESSAGE = "No Gmail leads yet. Connect Gmail in Settings to import your inbox.";

function resolveEmptyMessage(load: Awaited<ReturnType<typeof loadNexisLeadsForDashboard>>): string | null {
  if (load.leads.length > 0) {
    return null;
  }
  if (!load.ownerId) {
    return "Connect Gmail in Settings to load your lead queue.";
  }
  if (load.supabaseLeadCount > 0 && load.eligibleLeadCount === 0) {
    return `${EMPTY_GMAIL_MESSAGE} (${load.supabaseLeadCount} row(s) in Supabase are filtered out as non–real-estate.)`;
  }
  return EMPTY_GMAIL_MESSAGE;
}

export default async function FollowUpPage() {
  const load = await loadNexisLeadsForDashboard();
  const threads = filterFollowUpInboxThreads(load.inboxThreads, load.leads);
  const emptyMessage = resolveEmptyMessage(load);

  return (
    <div className="nexis-inbox-route nexis-main-tint">
      <NexisFollowUpHub
        leads={load.leads}
        threads={threads}
        emptyMessage={emptyMessage}
        loadError={load.loadError}
      />
    </div>
  );
}
