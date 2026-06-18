import type { Lead } from "@/data/leads";
import { filterFollowUpInboxThreads } from "@/lib/nexis/follow-up-queue";
import { inboxReadKey } from "@/lib/nexis/inbox-read-state";
import type { InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

function leadByIdMap(leads: Lead[]): Map<string, Lead> {
  return new Map(leads.map((lead) => [lead.id, lead]));
}

function followUpRows(threads: InboxThreadRow[], leads: Lead[]): InboxThreadRow[] {
  return filterFollowUpInboxThreads(
    threads.filter((thread) => thread.channel === "email"),
    leads,
  );
}

/** Unread inbound email that still needs a response. */
export function isUnreadNewMessageThread(
  thread: InboxThreadRow,
  lead: Lead | undefined,
  readKeys: Set<string>,
  followUpMessageIds?: Set<string>,
): boolean {
  if (thread.channel !== "email") {
    return false;
  }

  if (readKeys.has(inboxReadKey(thread.leadId, thread.messageId))) {
    return false;
  }

  if (followUpMessageIds && !followUpMessageIds.has(thread.messageId)) {
    return false;
  }

  return thread.emailUnread === true || lead?.emailUnread === true;
}

export function countNewMessages(
  threads: InboxThreadRow[],
  leads: Lead[],
  readKeys: Set<string>,
): number {
  const leadsById = leadByIdMap(leads);
  const pendingRows = followUpRows(threads, leads);

  return pendingRows.filter((thread) => {
    if (readKeys.has(inboxReadKey(thread.leadId, thread.messageId))) {
      return false;
    }
    const lead = leadsById.get(thread.leadId);
    return thread.emailUnread === true || lead?.emailUnread === true;
  }).length;
}

/** Distinct leads with at least one synced email thread. */
export function countActiveConversations(threads: InboxThreadRow[], leads: Lead[]): number {
  const activeLeadIds = new Set(
    threads.filter((thread) => thread.channel === "email").map((thread) => thread.leadId),
  );

  for (const lead of leads) {
    if ((lead.messages ?? []).some((message) => message.channel === "email")) {
      activeLeadIds.add(lead.id);
    }
  }

  return activeLeadIds.size;
}

/** Inbound emails still waiting for an agent reply. */
export function countFollowUpsDue(threads: InboxThreadRow[], leads: Lead[]): number {
  return followUpRows(threads, leads).length;
}

export function countEmailThreads(threads: InboxThreadRow[]): number {
  return threads.filter((thread) => thread.channel === "email").length;
}

export function countSmsThreads(threads: InboxThreadRow[]): number {
  return threads.filter((thread) => thread.channel === "text").length;
}

export function pendingResponseMessageIds(threads: InboxThreadRow[], leads: Lead[]): Set<string> {
  return new Set(followUpRows(threads, leads).map((thread) => thread.messageId));
}
