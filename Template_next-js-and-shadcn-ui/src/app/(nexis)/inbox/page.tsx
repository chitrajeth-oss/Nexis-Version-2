import { NexisLeadsDebugBanner } from "@/components/nexis/nexis-leads-debug-banner";
import { type InboxChannelFilter } from "@/components/nexis/nexis-inbox-cards";
import { NexisTodayGmailAutoSync } from "@/components/nexis/nexis-today-gmail-auto-sync";
import { NexisTodayHub } from "@/components/nexis/nexis-today-hub";
import { loadNexisLeadsForDashboard } from "@/lib/nexis/nexis-leads-data";

export const dynamic = "force-dynamic";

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

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string; debug?: string }>;
}) {
  const sp = await searchParams;
  const showDebug = sp.debug === "1" || process.env.NEXIS_DEBUG_LEADS === "true";

  const raw = (sp.channel ?? "all").toLowerCase();
  const channel: InboxChannelFilter =
    raw === "email" || raw === "text" ? (raw as InboxChannelFilter) : "all";

  const load = await loadNexisLeadsForDashboard();
  const emptyMessage = resolveEmptyMessage(load);

  return (
    <div className="nexis-inbox-route">
      <NexisTodayGmailAutoSync />
      {showDebug ? <NexisLeadsDebugBanner load={load} /> : null}
      <NexisTodayHub
        leads={load.leads}
        inboxThreads={load.inboxThreads}
        ownerDisplayName={load.ownerDisplayName}
        emptyMessage={emptyMessage}
        loadError={load.loadError}
        channel={channel}
      />
    </div>
  );
}
