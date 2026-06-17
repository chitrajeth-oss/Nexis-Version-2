import type { GmailSyncResult } from "@/lib/gmail/gmail-sync";

function formatSyncedAt(d: Date): string {
  return d.toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" });
}

/** One-line status for Today dashboard banner. */
export function formatGmailSyncBannerLine(result: Partial<GmailSyncResult>, syncedAt: Date): string {
  const accepted = result.emailsAccepted ?? 0;
  const messages = result.messagesSaved ?? 0;
  return `Last synced at ${formatSyncedAt(syncedAt)} · ${accepted} email${accepted === 1 ? "" : "s"} accepted · ${messages} message${messages === 1 ? "" : "s"} saved`;
}

export function formatGmailSyncSummary(result: Partial<GmailSyncResult>): string {
  const ignoredSamples = result.ignoredSamples ?? [];
  const lines = [
    `Emails scanned: ${result.emailsScanned ?? 0}`,
    `Emails accepted: ${result.emailsAccepted ?? 0}`,
    `Emails ignored: ${result.emailsIgnored ?? 0}`,
    `Threads synced: ${result.threadsSynced ?? 0} of ${result.threadsScanned ?? 0}`,
    `Leads created: ${result.leadsCreated ?? 0}`,
    `Leads updated: ${result.leadsUpdated ?? 0}`,
    `Conversations saved: ${result.conversationsSaved ?? 0}`,
    `Messages saved: ${result.messagesSaved ?? 0}`,
  ];

  if (ignoredSamples.length > 0) {
    lines.push("Ignored samples:");
    for (const s of ignoredSamples) {
      lines.push(`  • ${s.senderEmail} — "${s.subject.slice(0, 60)}" — ${s.reason}`);
    }
  }

  return lines.join("\n");
}
