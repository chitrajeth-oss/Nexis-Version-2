import type { Lead, Message } from "@/data/leads";
import type { InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

function emailMessagesChronological(lead: Lead): Message[] {
  return [...(lead.messages ?? [])]
    .filter((message) => message.channel === "email")
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function latestEmailMessage(lead: Lead): Message | null {
  const emails = emailMessagesChronological(lead);
  return emails.length ? emails[emails.length - 1] : null;
}

function leadEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

function threadMatchesLead(thread: InboxThreadRow, lead: Lead): boolean {
  return thread.leadId === lead.id || leadEmailKey(thread.leadEmail) === leadEmailKey(lead.email);
}

function threadRowFromLeadEmail(lead: Lead, message: Message, thread?: InboxThreadRow): InboxThreadRow {
  const text = message.content.trim();
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const subject = lines[0]?.slice(0, 140) || thread?.subject || "(no subject)";
  const body = lines.length > 1 ? lines.slice(1).join(" ") : text.slice(subject.length).trim();

  return {
    id: `follow-up-${lead.id}-${message.id}`,
    leadId: lead.id,
    leadName: lead.name,
    leadEmail: lead.email,
    subject,
    snippet: (body || text).slice(0, 120),
    occurredAt: new Date(message.timestamp),
    messageId: message.id,
    emailUnread: thread?.emailUnread === true || lead.emailUnread === true,
    channel: "email",
  };
}

function pendingInboundInSequence(emails: Message[]): Message[] {
  const pending: Message[] = [];
  for (let index = 0; index < emails.length; index += 1) {
    const message = emails[index];
    if (message.from !== "lead") {
      continue;
    }
    const hasAgentReplyAfter = emails.slice(index + 1).some((later) => later.from === "agent");
    if (!hasAgentReplyAfter) {
      pending.push(message);
    }
  }
  return pending;
}

function conversationBuckets(lead: Lead): Message[][] {
  const emails = emailMessagesChronological(lead);
  if (!emails.length) {
    return [];
  }

  const hasConversationIds = emails.some((message) => message.conversationId);
  if (!hasConversationIds) {
    return [emails];
  }

  const buckets = new Map<string, Message[]>();
  for (const message of emails) {
    const key = message.conversationId ?? "unknown";
    const bucket = buckets.get(key) ?? [];
    bucket.push(message);
    buckets.set(key, bucket);
  }

  return [...buckets.values()];
}

/** Inbound emails per conversation that still have no agent reply after them. */
export function inboundEmailsNeedingResponse(lead: Lead): Message[] {
  const buckets = conversationBuckets(lead);
  if (!buckets.length) {
    return lead.status === "waiting" ? [] : [];
  }

  const pending = buckets.flatMap((emails) => pendingInboundInSequence(emails));

  if (pending.length === 0 && lead.status === "waiting") {
    const latest = emailMessagesChronological(lead).at(-1);
    if (latest?.from === "lead") {
      return [latest];
    }
  }

  return pending;
}

export function inboundEmailsNeedingResponseForConversation(
  lead: Lead,
  conversationId: string,
): Message[] {
  const emails = emailMessagesChronological(lead).filter(
    (message) => message.conversationId === conversationId,
  );
  if (!emails.length) {
    return [];
  }
  return pendingInboundInSequence(emails);
}

/** True when at least one inbound email still needs an agent reply. */
export function leadNeedsFollowUpResponse(lead: Lead): boolean {
  return inboundEmailsNeedingResponse(lead).length > 0;
}

export function countFollowUpEmails(leads: Lead[]): number {
  return leads.reduce((total, lead) => total + inboundEmailsNeedingResponse(lead).length, 0);
}

/** @deprecated Prefer countFollowUpEmails — kept for callers expecting lead count. */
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

function threadLatestNeedsResponse(lead: Lead, thread: InboxThreadRow): boolean {
  const pending = inboundEmailsNeedingResponseForConversation(lead, thread.id);
  if (pending.some((message) => message.id === thread.messageId)) {
    return true;
  }
  if (pending.length > 0) {
    return false;
  }

  const pendingAll = inboundEmailsNeedingResponse(lead);
  return pendingAll.some((message) => message.id === thread.messageId);
}

/**
 * One inbox row per inbound email still waiting for an agent reply.
 * Scoped per Gmail conversation so a reply in one thread does not clear another.
 */
export function filterFollowUpInboxThreads(threads: InboxThreadRow[], leads: Lead[]): InboxThreadRow[] {
  const emailThreads = threads.filter((thread) => thread.channel === "email");
  const leadsById = new Map(leads.map((lead) => [lead.id, lead]));
  const rows: InboxThreadRow[] = [];
  const seen = new Set<string>();

  for (const thread of emailThreads) {
    const lead = leadsById.get(thread.leadId);
    if (!lead) {
      continue;
    }

    const pending = inboundEmailsNeedingResponseForConversation(lead, thread.id);
    const pendingMessages =
      pending.length > 0
        ? pending
        : threadLatestNeedsResponse(lead, thread)
          ? [lead.messages.find((message) => message.id === thread.messageId)].filter(
              (message): message is Message => message != null,
            )
          : [];

    for (const message of pendingMessages) {
      const key = `${lead.id}:${message.id}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);

      const exact =
        thread.messageId === message.id
          ? thread
          : emailThreads.find(
              (candidate) =>
                threadMatchesLead(candidate, lead) &&
                candidate.id === thread.id &&
                candidate.messageId === message.id,
            );

      rows.push(exact ?? threadRowFromLeadEmail(lead, message, thread));
    }
  }

  for (const lead of leads) {
    for (const message of inboundEmailsNeedingResponse(lead)) {
      const key = `${lead.id}:${message.id}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const exact = emailThreads.find(
        (thread) => threadMatchesLead(thread, lead) && thread.messageId === message.id,
      );
      rows.push(exact ?? threadRowFromLeadEmail(lead, message));
    }
  }

  return rows.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
}

export function latestEmailMessageForLead(lead: Lead): Message | null {
  return latestEmailMessage(lead);
}
