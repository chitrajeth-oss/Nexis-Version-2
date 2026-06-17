import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Lead } from "@/data/leads";
import { GMAIL_LEAD_SOURCE, GMAIL_LEAD_SOURCE_TYPE, isLeadEligibleForDashboard } from "@/lib/gmail/gmail-sync-filters";
import {
  applyConversationUnreadToLead,
  mapLeadRowToLead,
  type NexisLeadRow,
  type NexisMsgRow,
} from "@/lib/nexis/nexis-lead-mapper";
import { buildInboxThreadRows, type InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

export type LocalConversationRow = {
  id: string;
  owner_id: string;
  lead_id: string;
  channel: string;
  subject: string | null;
  gmail_thread_id: string;
  snippet: string | null;
  email_unread?: boolean | null;
  updated_at: string;
};

export type LocalMessageRow = {
  id: string;
  conversation_id: string;
  gmail_message_id: string;
  direction: string;
  from_email: string | null;
  to_emails: string[] | null;
  snippet: string | null;
  body_text: string | null;
  headers: Record<string, string> | null;
  occurred_at: string | null;
};

type OwnerLeadsData = {
  leads: NexisLeadRow[];
  conversations: LocalConversationRow[];
  messages: LocalMessageRow[];
};

const LOCAL_DIR = path.join(process.cwd(), ".nexis-local");
const LOCAL_FILE = path.join(LOCAL_DIR, "leads-data.json");

export function allowLocalLeadsStore(): boolean {
  return process.env.NEXIS_LOCAL_GMAIL_STORE === "true" || process.env.NODE_ENV === "development";
}

async function readAllOwners(): Promise<Record<string, OwnerLeadsData>> {
  try {
    const raw = await readFile(LOCAL_FILE, "utf8");
    return JSON.parse(raw) as Record<string, OwnerLeadsData>;
  } catch {
    return {};
  }
}

async function writeAllOwners(data: Record<string, OwnerLeadsData>): Promise<void> {
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(LOCAL_FILE, JSON.stringify(data, null, 2), "utf8");
}

async function readOwnerData(ownerId: string): Promise<OwnerLeadsData> {
  const all = await readAllOwners();
  return all[ownerId] ?? { leads: [], conversations: [], messages: [] };
}

async function writeOwnerData(ownerId: string, data: OwnerLeadsData): Promise<void> {
  const all = await readAllOwners();
  all[ownerId] = data;
  await writeAllOwners(all);
}

export async function buildLocalLeadCache(ownerId: string): Promise<Map<string, string>> {
  const data = await readOwnerData(ownerId);
  const cache = new Map<string, string>();
  for (const row of data.leads) {
    if (row.email) {
      cache.set(row.email.trim().toLowerCase(), row.id);
    }
  }
  return cache;
}

export async function upsertLocalLeadForAcceptedThread(params: {
  ownerId: string;
  email: string;
  displayName: string | null;
  leadQualityReason: string;
  gmailThreadId: string;
  gmailMessageId: string;
  lastActivityAt: string;
  emailUnread: boolean;
  leadCache: Map<string, string>;
  stats: { leadsCreated: number; leadsUpdated: number };
}): Promise<string> {
  const norm = params.email.trim().toLowerCase();
  if (!norm.includes("@")) {
    throw new Error("Invalid lead email");
  }

  const data = await readOwnerData(params.ownerId);
  const fallbackName = norm.split("@")[0] ?? "Lead";
  const name = (params.displayName?.trim() || fallbackName).slice(0, 200);

  const cachedId = params.leadCache.get(norm);
  const existing = cachedId
    ? data.leads.find((l) => l.id === cachedId)
    : data.leads.find((l) => l.email.trim().toLowerCase() === norm);

  const rowPayload: NexisLeadRow = {
    id: existing?.id ?? randomUUID(),
    name,
    email: norm,
    phone: existing?.phone ?? null,
    source: GMAIL_LEAD_SOURCE,
    lead_source_type: GMAIL_LEAD_SOURCE_TYPE,
    lead_quality_reason: params.leadQualityReason,
    last_activity_at: params.lastActivityAt,
    email_unread: params.emailUnread,
    updated_at: params.lastActivityAt,
    created_at: existing?.created_at ?? params.lastActivityAt,
  };

  if (existing) {
    Object.assign(existing, rowPayload);
    params.stats.leadsUpdated += 1;
  } else {
    data.leads.push(rowPayload);
    params.stats.leadsCreated += 1;
  }

  params.leadCache.set(norm, rowPayload.id);
  await writeOwnerData(params.ownerId, data);
  return rowPayload.id;
}

export async function findLocalConversationByThread(
  ownerId: string,
  gmailThreadId: string,
): Promise<LocalConversationRow | null> {
  const data = await readOwnerData(ownerId);
  return data.conversations.find((c) => c.gmail_thread_id === gmailThreadId) ?? null;
}

export async function upsertLocalConversation(params: {
  ownerId: string;
  leadId: string;
  gmailThreadId: string;
  subject: string;
  snippet: string | null;
  emailUnread?: boolean;
}): Promise<{ id: string; created: boolean }> {
  const data = await readOwnerData(params.ownerId);
  const now = new Date().toISOString();
  const existing = data.conversations.find(
    (c) => c.owner_id === params.ownerId && c.gmail_thread_id === params.gmailThreadId,
  );

  if (existing) {
    existing.lead_id = params.leadId;
    existing.subject = params.subject;
    existing.snippet = params.snippet;
    existing.email_unread = params.emailUnread ?? false;
    existing.updated_at = now;
    await writeOwnerData(params.ownerId, data);
    return { id: existing.id, created: false };
  }

  const row: LocalConversationRow = {
    id: randomUUID(),
    owner_id: params.ownerId,
    lead_id: params.leadId,
    channel: "email",
    subject: params.subject,
    gmail_thread_id: params.gmailThreadId,
    snippet: params.snippet,
    email_unread: params.emailUnread ?? false,
    updated_at: now,
  };
  data.conversations.push(row);
  await writeOwnerData(params.ownerId, data);
  return { id: row.id, created: true };
}

export async function refreshLocalLeadEmailUnread(ownerId: string, leadId: string): Promise<void> {
  const data = await readOwnerData(ownerId);
  const unread = data.conversations.some((c) => c.lead_id === leadId && c.email_unread === true);
  const lead = data.leads.find((l) => l.id === leadId);
  if (!lead) {
    return;
  }
  lead.email_unread = unread;
  await writeOwnerData(ownerId, data);
}

export async function markLocalThreadRead(
  ownerId: string,
  leadId: string,
  gmailMessageId?: string | null,
): Promise<boolean> {
  const data = await readOwnerData(ownerId);
  const conversationIds = new Set<string>();

  if (gmailMessageId) {
    const message = data.messages.find((m) => m.gmail_message_id === gmailMessageId);
    if (message) {
      conversationIds.add(message.conversation_id);
    }
  }

  if (conversationIds.size === 0) {
    for (const conv of data.conversations) {
      if (conv.lead_id === leadId && conv.email_unread === true) {
        conversationIds.add(conv.id);
      }
    }
  }

  let marked = false;
  for (const conv of data.conversations) {
    if (conversationIds.has(conv.id) && conv.email_unread === true) {
      conv.email_unread = false;
      marked = true;
    }
  }

  if (!marked) {
    return false;
  }

  const lead = data.leads.find((l) => l.id === leadId);
  if (lead) {
    lead.email_unread = data.conversations.some((c) => c.lead_id === leadId && c.email_unread === true);
  }

  await writeOwnerData(ownerId, data);
  return true;
}

export async function listLocalMessageIdsForConversation(
  ownerId: string,
  conversationId: string,
): Promise<Set<string>> {
  const data = await readOwnerData(ownerId);
  return new Set(
    data.messages.filter((m) => m.conversation_id === conversationId).map((m) => m.gmail_message_id),
  );
}

export async function upsertLocalMessage(params: {
  ownerId: string;
  conversationId: string;
  gmailMessageId: string;
  direction: string;
  fromEmail: string | null;
  toEmails: string[] | null;
  snippet: string | null;
  bodyText: string;
  headers: Record<string, string>;
  occurredAt: string;
}): Promise<{ created: boolean }> {
  const data = await readOwnerData(params.ownerId);
  const existing = data.messages.find(
    (m) =>
      m.conversation_id === params.conversationId && m.gmail_message_id === params.gmailMessageId,
  );

  if (existing) {
    existing.direction = params.direction;
    existing.from_email = params.fromEmail;
    existing.to_emails = params.toEmails;
    existing.snippet = params.snippet;
    existing.body_text = params.bodyText;
    existing.headers = params.headers;
    existing.occurred_at = params.occurredAt;
    await writeOwnerData(params.ownerId, data);
    return { created: false };
  }

  data.messages.push({
    id: randomUUID(),
    conversation_id: params.conversationId,
    gmail_message_id: params.gmailMessageId,
    direction: params.direction,
    from_email: params.fromEmail,
    to_emails: params.toEmails,
    snippet: params.snippet,
    body_text: params.bodyText,
    headers: params.headers,
    occurred_at: params.occurredAt,
  });
  await writeOwnerData(params.ownerId, data);
  return { created: true };
}

export async function loadLocalLeadsForDashboard(ownerId: string): Promise<{
  leads: Lead[];
  supabaseLeadCount: number;
  eligibleLeadCount: number;
}> {
  const data = await readOwnerData(ownerId);
  const supabaseLeadCount = data.leads.length;
  const eligible = data.leads.filter((row) => isLeadEligibleForDashboard(row));
  const eligibleLeadCount = eligible.length;

  if (eligibleLeadCount === 0) {
    return { leads: [], supabaseLeadCount, eligibleLeadCount: 0 };
  }

  const convToLead = new Map<string, string>();
  const convUnreadByLead = new Map<string, boolean>();
  for (const c of data.conversations) {
    convToLead.set(c.id, c.lead_id);
    if (c.email_unread === true) {
      convUnreadByLead.set(c.lead_id, true);
    }
  }

  const msgsByLead = new Map<string, NexisMsgRow[]>();
  for (const id of eligible.map((l) => l.id)) {
    msgsByLead.set(id, []);
  }

  for (const m of data.messages) {
    const leadId = convToLead.get(m.conversation_id);
    if (!leadId) {
      continue;
    }
    const bucket = msgsByLead.get(leadId);
    if (!bucket) {
      continue;
    }
    bucket.push({
      id: m.id,
      gmail_message_id: m.gmail_message_id,
      conversation_id: m.conversation_id,
      snippet: m.snippet,
      body_text: m.body_text,
      occurred_at: m.occurred_at,
      direction: m.direction,
      headers: m.headers,
    });
  }

  const leads = eligible
    .map((row) =>
      applyConversationUnreadToLead(
        mapLeadRowToLead(row, msgsByLead.get(row.id) ?? []),
        row,
        convUnreadByLead.get(row.id) === true,
      ),
    )
    .sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());

  return { leads, supabaseLeadCount, eligibleLeadCount };
}

export async function loadLocalInboxThreads(ownerId: string): Promise<InboxThreadRow[]> {
  const data = await readOwnerData(ownerId);
  const eligible = data.leads.filter((row) => isLeadEligibleForDashboard(row));
  const eligibleIds = new Set(eligible.map((l) => l.id));

  const conversations = data.conversations
    .filter((c) => eligibleIds.has(c.lead_id))
    .map((c) => ({
      id: c.id,
      leadId: c.lead_id,
      subject: c.subject,
      emailUnread: c.email_unread,
    }));

  const messages: NexisMsgRow[] = data.messages.map((m) => ({
    id: m.id,
    gmail_message_id: m.gmail_message_id,
    conversation_id: m.conversation_id,
    snippet: m.snippet,
    body_text: m.body_text,
    occurred_at: m.occurred_at,
    direction: m.direction,
    headers: m.headers,
  }));

  return buildInboxThreadRows(eligible, conversations, messages);
}

export async function resolveLocalLeadById(ownerId: string, leadId: string): Promise<Lead | undefined> {
  const { leads } = await loadLocalLeadsForDashboard(ownerId);
  return leads.find((l) => l.id === leadId);
}

export async function resolveLocalLeadGmailContext(
  ownerId: string,
  leadId: string,
): Promise<{
  conversationId: string;
  gmailThreadId: string;
  subject: string;
  inboundHeaders: Record<string, string> | null;
} | null> {
  const data = await readOwnerData(ownerId);
  const conv = data.conversations
    .filter((c) => c.lead_id === leadId && c.gmail_thread_id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];

  if (!conv) {
    return null;
  }

  const inbound = data.messages
    .filter((m) => m.conversation_id === conv.id && m.direction === "inbound")
    .sort((a, b) => (b.occurred_at ?? "").localeCompare(a.occurred_at ?? ""))[0];

  return {
    conversationId: conv.id,
    gmailThreadId: conv.gmail_thread_id,
    subject: conv.subject?.trim() || "(no subject)",
    inboundHeaders: inbound?.headers ?? null,
  };
}
