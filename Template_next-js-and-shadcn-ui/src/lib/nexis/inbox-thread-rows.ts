import type { Lead, Message } from "@/data/leads";
import { resolveStoredMessageTimestamp } from "@/lib/gmail/message-occurred-at";
import type { NexisMsgRow } from "@/lib/nexis/nexis-lead-mapper";

export type InboxThreadRow = {
  id: string;
  leadId: string;
  leadName: string;
  leadEmail: string;
  subject: string;
  snippet: string;
  occurredAt: Date;
  messageId: string;
  emailUnread: boolean;
  channel: Message["channel"];
};

type ConversationSlice = {
  id: string;
  leadId: string;
  subject: string | null;
  emailUnread?: boolean | null;
};

type LeadSlice = {
  id: string;
  name: string;
  email: string;
};

function messageTimeMs(timestamp: Date | string): number {
  return new Date(timestamp).getTime();
}

export function oneLineSnippet(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) {
    return flat;
  }
  return `${flat.slice(0, max)}…`;
}

/** Full local date + time for inbox list — e.g. "Jun 16, 2026, 6:13 PM". */
export function formatGmailStyleTimestamp(d: Date): string {
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function mapStoredMessage(m: NexisMsgRow): Message | null {
  const timestamp = resolveStoredMessageTimestamp(m);
  if (!timestamp) {
    return null;
  }

  return {
    id: m.gmail_message_id || m.id,
    content: (m.body_text?.trim() || m.snippet || "(no body)").slice(0, 8000),
    timestamp,
    from: m.direction === "outbound" ? "agent" : "lead",
    channel: "email",
  };
}

export function buildInboxThreadRows(
  leads: LeadSlice[],
  conversations: ConversationSlice[],
  messages: NexisMsgRow[],
): InboxThreadRow[] {
  const leadById = new Map(leads.map((l) => [l.id, l]));
  const msgsByConv = new Map<string, NexisMsgRow[]>();

  for (const m of messages) {
    const bucket = msgsByConv.get(m.conversation_id) ?? [];
    bucket.push(m);
    msgsByConv.set(m.conversation_id, bucket);
  }

  const rows: InboxThreadRow[] = [];

  for (const conv of conversations) {
    const lead = leadById.get(conv.leadId);
    if (!lead) {
      continue;
    }

    const rawMsgs = msgsByConv.get(conv.id) ?? [];
    const mapped = rawMsgs
      .map((m) => mapStoredMessage(m))
      .filter((m): m is Message => m != null)
      .sort((a, b) => messageTimeMs(b.timestamp) - messageTimeMs(a.timestamp));

    if (!mapped.length) {
      continue;
    }

    const latest = mapped[0];
    const { subject: parsedSubject, body } = parseSubjectBody(latest.content);
    const subject = conv.subject?.trim() || parsedSubject;

    rows.push({
      id: conv.id,
      leadId: lead.id,
      leadName: lead.name,
      leadEmail: lead.email,
      subject,
      snippet: body || latest.content,
      occurredAt: new Date(latest.timestamp),
      messageId: latest.id,
      emailUnread: conv.emailUnread === true && latest.from === "lead",
      channel: "email",
    });
  }

  return rows.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
}

function parseSubjectBody(content: string): { subject: string; body: string } {
  const text = content.trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const subject = lines[0]?.slice(0, 140) || "(no subject)";
  const body = lines.length > 1 ? lines.slice(1).join(" ") : text.slice(subject.length).trim();
  return { subject, body: body || text };
}

/** One lead per email address — keeps the row with the most messages. */
export function dedupeLeadsByEmail(leads: Lead[]): Lead[] {
  const byEmail = new Map<string, Lead>();

  for (const lead of leads) {
    const key = lead.email.trim().toLowerCase();
    const existing = byEmail.get(key);
    if (!existing) {
      byEmail.set(key, lead);
      continue;
    }

    const primary = existing.messages.length >= lead.messages.length ? existing : lead;
    const secondary = primary === existing ? lead : existing;
    const messageIds = new Set(primary.messages.map((m) => m.id));
    const mergedMessages = [
      ...primary.messages,
      ...secondary.messages.filter((m) => !messageIds.has(m.id)),
    ].sort((a, b) => messageTimeMs(a.timestamp) - messageTimeMs(b.timestamp));

    const latest = mergedMessages[mergedMessages.length - 1];

    byEmail.set(key, {
      ...primary,
      emailUnread: primary.emailUnread === true || secondary.emailUnread === true,
      messages: mergedMessages,
      lastMessage: latest?.content ?? primary.lastMessage,
      lastMessageTime: latest ? new Date(latest.timestamp) : primary.lastMessageTime,
    });
  }

  return [...byEmail.values()].sort(
    (a, b) => messageTimeMs(b.lastMessageTime) - messageTimeMs(a.lastMessageTime),
  );
}

export function filterInboxThreadsByChannel(
  rows: InboxThreadRow[],
  channel: "all" | "email" | "text",
): InboxThreadRow[] {
  if (channel === "all") {
    return rows;
  }
  return rows.filter((r) => r.channel === channel);
}
