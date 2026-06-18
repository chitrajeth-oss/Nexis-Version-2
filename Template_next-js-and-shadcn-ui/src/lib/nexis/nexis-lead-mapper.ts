import type { Lead, Message } from "@/data/leads";
import { resolveStoredMessageTimestamp } from "@/lib/gmail/message-occurred-at";
import { isGmailSyncedLeadSource } from "@/lib/gmail/gmail-sync-filters";
export type NexisLeadRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: string | null;
  lead_source_type: string | null;
  lead_quality_reason: string | null;
  last_activity_at: string | null;
  email_unread?: boolean | null;
  updated_at: string;
  created_at: string;
};

export type NexisMsgRow = {
  id: string;
  gmail_message_id: string;
  conversation_id: string;
  snippet: string | null;
  body_text: string | null;
  occurred_at: string | null;
  direction: string;
  headers?: Record<string, string> | null;
  created_at?: string | null;
};

export function resolveMessageTimestamp(m: NexisMsgRow): Date | null {
  return resolveStoredMessageTimestamp(m);
}

export function mapLeadRowToLead(row: NexisLeadRow, msgRows: NexisMsgRow[]): Lead {
  const rowCreated = new Date(row.created_at);

  const sorted = [...msgRows].sort((a, b) => {
    const ta = resolveMessageTimestamp(a)?.getTime() ?? 0;
    const tb = resolveMessageTimestamp(b)?.getTime() ?? 0;
    return ta - tb;
  });

  const messages: Message[] = sorted.map((m) => ({
    id: m.gmail_message_id || m.id,
    content: (m.body_text?.trim() || m.snippet || "(no body)").slice(0, 8000),
    timestamp: resolveMessageTimestamp(m) ?? rowCreated,
    from: m.direction === "outbound" ? "agent" : "lead",
    channel: "email",
    conversationId: m.conversation_id,
  }));

  const latest = messages.length ? messages[messages.length - 1] : undefined;
  const lastMessage =
    latest?.content ??
    (isGmailSyncedLeadSource(row.source, row.lead_source_type) ? "Gmail conversation" : row.email);
  const lastMessageTime = latest?.timestamp ?? new Date(row.last_activity_at ?? row.updated_at);

  let status: Lead["status"] = "active";
  if (messages.length === 0) {
    status = "new";
  } else if (latest?.from === "lead") {
    status = "waiting";
  }

  const urgency: Lead["urgency"] = status === "waiting" ? "high" : "medium";

  return {
    id: row.id,
    name: row.name?.trim() || row.email.split("@")[0] || "Lead",
    email: row.email,
    phone: row.phone ?? undefined,
    lastMessage,
    lastMessageTime,
    urgency,
    status,
    messages,
    source: row.source ?? "Supabase",
    stage: "new",
    nextAction: status === "waiting" ? "Reply in Gmail thread" : undefined,
    emailUnread: resolveEmailUnread(row, status),
  };
}

/** Gmail-synced leads use stored unread flags only; mock leads keep status heuristic. */
export function resolveEmailUnread(row: NexisLeadRow, status: Lead["status"], conversationUnread = false): boolean {
  if (isGmailSyncedLeadSource(row.source, row.lead_source_type)) {
    return conversationUnread || row.email_unread === true;
  }
  return status === "waiting" || status === "new";
}

export function applyConversationUnreadToLead(lead: Lead, row: NexisLeadRow, conversationUnread: boolean): Lead {
  return {
    ...lead,
    emailUnread: resolveEmailUnread(row, lead.status, conversationUnread),
  };
}
