import type { Lead, Message } from "@/data/leads";
import type { InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

function latestEmailMessage(lead: Lead): Message | null {
  const emails = lead.messages.filter((m) => m.channel === "email");
  if (!emails.length) {
    return null;
  }
  return [...emails].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  )[0];
}

function leadEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

function threadMatchesLead(thread: InboxThreadRow, lead: Lead): boolean {
  return thread.leadId === lead.id || leadEmailKey(thread.leadEmail) === leadEmailKey(lead.email);
}

function threadRowFromLeadEmail(lead: Lead, latest: Message): InboxThreadRow {
  const text = latest.content.trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const subject = lines[0]?.slice(0, 140) || "(no subject)";
  const body = lines.length > 1 ? lines.slice(1).join(" ") : text.slice(subject.length).trim();

  return {
    id: `follow-up-${lead.id}-${latest.id}`,
    leadId: lead.id,
    leadName: lead.name,
    leadEmail: lead.email,
    subject,
    snippet: (body || text).slice(0, 120),
    occurredAt: new Date(latest.timestamp),
    messageId: latest.id,
    emailUnread: lead.emailUnread === true,
    channel: "email",
  };
}

/** True when the lead's latest email is inbound — agent still owes a reply. */
export function leadNeedsFollowUpResponse(lead: Lead): boolean {
  const latest = latestEmailMessage(lead);
  return latest?.from === "lead";
}

export function countFollowUpLeads(leads: Lead[]): number {
  return leads.filter(leadNeedsFollowUpResponse).length;
}

export function sortFollowUpLeads(leads: Lead[]): Lead[] {
  return [...leads]
    .filter(leadNeedsFollowUpResponse)
    .sort((a, b) => {
      const da = new Date(a.reminderDue ?? a.lastMessageTime).getTime();
      const db = new Date(b.reminderDue ?? b.lastMessageTime).getTime();
      return da - db;
    });
}

/**
 * One inbox row per follow-up lead — matches `countFollowUpLeads` on the dashboard.
 */
export function filterFollowUpInboxThreads(threads: InboxThreadRow[], leads: Lead[]): InboxThreadRow[] {
  const followUpLeads = sortFollowUpLeads(leads);
  const emailThreads = threads.filter((t) => t.channel === "email");

  return followUpLeads
    .map((lead) => {
      const latest = latestEmailMessage(lead);
      if (!latest || latest.from !== "lead") {
        return null;
      }

      const exact = emailThreads.find(
        (t) => threadMatchesLead(t, lead) && t.messageId === latest.id,
      );
      if (exact) {
        return exact;
      }

      const inboundThread = emailThreads
        .filter((t) => threadMatchesLead(t, lead))
        .filter((t) => {
          const msg = lead.messages.find((m) => m.id === t.messageId);
          return msg?.from === "lead";
        })
        .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())[0];

      return inboundThread ?? threadRowFromLeadEmail(lead, latest);
    })
    .filter((row): row is InboxThreadRow => row != null);
}
