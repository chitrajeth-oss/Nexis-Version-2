import type { SupabaseClient } from "@supabase/supabase-js";

import {
  buildThreadCorpus,
  GMAIL_LEAD_SOURCE,
  GMAIL_LEAD_SOURCE_TYPE,
  isIgnoredSenderOrDomain,
  shouldSyncThreadForNexis,
} from "@/lib/gmail/gmail-sync-filters";
import { occurredAtIsoFromGmailMessage } from "@/lib/gmail/message-occurred-at";
import { resolveNexisConversationUnread } from "@/lib/nexis/mark-conversation-read";
import {
  getGmailThreadFull,
  listGmailThreads,
  listGmailUnreadThreadIds,
  refreshGoogleAccessToken,
  type GmailMessageFull,
  type GmailPayload,
} from "@/lib/gmail/google-api";

function headerMap(msg: GmailMessageFull): Map<string, string> {
  const m = new Map<string, string>();
  for (const h of msg.payload?.headers ?? []) {
    if (h.name && h.value) {
      m.set(h.name.toLowerCase(), h.value);
    }
  }
  return m;
}

/** Pull participant emails from common Gmail headers. */
export function collectParticipantEmails(msg: GmailMessageFull): Set<string> {
  const emails = new Set<string>();
  const headers = headerMap(msg);
  for (const key of ["from", "to", "cc", "delivered-to", "reply-to"]) {
    const raw = headers.get(key);
    if (!raw) {
      continue;
    }
    for (const e of parseEmailAddresses(raw)) {
      emails.add(e);
    }
  }
  return emails;
}

function parseEmailAddresses(raw: string): string[] {
  const out: string[] = [];
  const segments = raw.split(",");
  for (let seg of segments) {
    seg = seg.trim();
    const angle = seg.match(/<([^>]+)>/);
    const candidate = angle?.[1]?.trim() ?? seg.replaceAll('"', "").trim();
    if (candidate.includes("@")) {
      out.push(candidate.toLowerCase());
    }
  }
  return out;
}

function decodeBase64Url(data: string): string {
  const pad = data.length % 4 === 0 ? "" : "=".repeat(4 - (data.length % 4));
  const b64 = data.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(b64, "base64").toString("utf8");
}

export function extractPlainTextBody(payload?: GmailPayload): string {
  if (!payload) {
    return "";
  }
  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts) {
    for (const p of payload.parts) {
      const inner = extractPlainTextBody(p);
      if (inner) {
        return inner;
      }
    }
  }
  return "";
}

function guessDirection(headers: Map<string, string>, agentEmail: string | null): "inbound" | "outbound" {
  const from = parseEmailAddresses(headers.get("from") ?? "")[0] ?? "";
  if (agentEmail && from && from === agentEmail.toLowerCase()) {
    return "outbound";
  }
  return "inbound";
}

/** Parse `Display Name <email@host>` or bare email. */
export function parseFromHeader(raw: string | undefined): { email: string; name: string | null } | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  const angleIdx = trimmed.lastIndexOf("<");
  if (angleIdx !== -1 && trimmed.endsWith(">")) {
    const display = trimmed.slice(0, angleIdx).trim().replace(/^"|"$/g, "").replace(/^'|'$/g, "").trim();
    const inner = trimmed.slice(angleIdx + 1, -1).trim().toLowerCase();
    if (inner.includes("@")) {
      return { email: inner, name: display.length > 0 ? display : null };
    }
  }
  const bare = parseEmailAddresses(trimmed)[0];
  return bare ? { email: bare, name: null } : null;
}

function messageSortKey(m: GmailMessageFull): number {
  if (m.internalDate != null) {
    return Number(m.internalDate);
  }
  return 0;
}

/**
 * Pick the primary external party for this thread (for lead + conversation).
 * Prefers earliest inbound From that is not the connected mailbox and not automated.
 */
export function pickPrimaryCounterparty(
  messages: GmailMessageFull[] | undefined,
  agentEmail: string | null,
): { email: string; name: string | null } | null {
  const sorted = [...(messages ?? [])].sort((a, b) => messageSortKey(a) - messageSortKey(b));
  const agent = agentEmail?.trim().toLowerCase() ?? null;

  for (const msg of sorted) {
    const rawFrom = headerMap(msg).get("from");
    const parsed = parseFromHeader(rawFrom);
    if (!parsed) {
      continue;
    }
    if (agent && parsed.email === agent) {
      continue;
    }
    if (isIgnoredSenderOrDomain(parsed.email, parsed.name)) {
      continue;
    }
    return parsed;
  }

  for (const msg of sorted) {
    const headers = headerMap(msg);
    const pools = [
      ...parseEmailAddresses(headers.get("to") ?? ""),
      ...parseEmailAddresses(headers.get("cc") ?? ""),
    ];
    for (const e of pools) {
      if (agent && e === agent) {
        continue;
      }
      if (isIgnoredSenderOrDomain(e)) {
        continue;
      }
      return { email: e, name: null };
    }
  }

  return null;
}

function isMissingLeadColumnError(message: string): boolean {
  return (
    message.includes("last_activity_at") ||
    message.includes("gmail_thread_id") ||
    message.includes("gmail_message_id") ||
    message.includes("email_unread") ||
    message.includes("lead_quality_reason") ||
    message.includes("lead_source_type") ||
    message.includes("does not exist") ||
    message.includes("42703")
  );
}

/** True when Gmail still marks the thread or any message as UNREAD. */
export function gmailThreadHasUnread(messages: GmailMessageFull[]): boolean {
  return messages.some((m) => m.labelIds?.includes("UNREAD"));
}

function threadHasNewInbound(
  msgs: GmailMessageFull[],
  existingMsgIds: Set<string>,
  agentEmail: string | null,
): boolean {
  for (const msg of msgs) {
    if (existingMsgIds.has(msg.id)) {
      continue;
    }
    const headers = headerMap(msg);
    if (guessDirection(headers, agentEmail) === "inbound") {
      return true;
    }
  }
  return false;
}

function resolveThreadUnread(threadId: string, messages: GmailMessageFull[], unreadThreadIds: Set<string>): boolean {
  if (unreadThreadIds.has(threadId)) {
    return true;
  }
  return gmailThreadHasUnread(messages);
}

function isMissingConversationColumnError(message: string): boolean {
  return message.includes("email_unread") || message.includes("does not exist") || message.includes("42703");
}

async function refreshLeadEmailUnread(
  supabase: SupabaseClient,
  ownerId: string,
  leadId: string,
): Promise<void> {
  const { data, error } = await supabase.from("conversations").select("email_unread").eq("lead_id", leadId);

  if (error) {
    if (isMissingConversationColumnError(error.message)) {
      return;
    }
    throw new Error(`Conversation unread lookup failed: ${error.message}`);
  }

  const unread = ((data ?? []) as { email_unread?: boolean | null }[]).some((row) => row.email_unread === true);
  const { error: updateError } = await supabase
    .from("leads")
    .update({ email_unread: unread })
    .eq("id", leadId)
    .eq("owner_id", ownerId);

  if (updateError && !isMissingLeadColumnError(updateError.message)) {
    throw new Error(`Lead unread refresh failed: ${updateError.message}`);
  }
}

function buildLeadRowPayload(params: {
  ownerId: string;
  email: string;
  name: string;
  leadQualityReason: string;
  lastActivityAt: string;
  gmailThreadId: string;
  gmailMessageId: string;
  emailUnread: boolean;
  includeActivityColumns: boolean;
}): Record<string, unknown> {
  const base: Record<string, unknown> = {
    owner_id: params.ownerId,
    email: params.email,
    name: params.name,
    source: GMAIL_LEAD_SOURCE,
    lead_source_type: GMAIL_LEAD_SOURCE_TYPE,
    lead_quality_reason: params.leadQualityReason,
    updated_at: params.lastActivityAt,
  };
  base.email_unread = params.emailUnread;
  if (params.includeActivityColumns) {
    base.last_activity_at = params.lastActivityAt;
    base.gmail_thread_id = params.gmailThreadId;
    base.gmail_message_id = params.gmailMessageId;
  }
  return base;
}

async function writeLeadUpdate(
  supabase: SupabaseClient,
  ownerId: string,
  leadId: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from("leads").update(payload).eq("id", leadId).eq("owner_id", ownerId);
  if (error) {
    throw new Error(`Lead update failed: ${error.message}`);
  }
}

async function writeLeadInsert(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
): Promise<{ id: string; duplicate: boolean }> {
  const { data, error } = await supabase.from("leads").insert(payload).select("id").single();
  if (error) {
    if (error.code === "23505") {
      return { id: "", duplicate: true };
    }
    throw new Error(`Lead insert failed: ${error.message}`);
  }
  return { id: (data as { id: string }).id, duplicate: false };
}

async function upsertLeadForAcceptedThread(
  supabase: SupabaseClient,
  ownerId: string,
  email: string,
  displayName: string | null,
  leadQualityReason: string,
  gmailThreadId: string,
  gmailMessageId: string,
  lastActivityAt: string,
  emailUnread: boolean,
  leadCache: Map<string, string>,
  stats: { leadsCreated: number; leadsUpdated: number },
): Promise<string> {
  const norm = email.trim().toLowerCase();
  if (!norm.includes("@")) {
    throw new Error("Invalid lead email");
  }

  const fallbackName = norm.split("@")[0] ?? "Lead";
  const name = (displayName?.trim() || fallbackName).slice(0, 200);

  const applyWrite = async (mode: "insert" | "update", leadId?: string): Promise<string> => {
    let includeActivity = true;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const payload = buildLeadRowPayload({
        ownerId,
        email: norm,
        name,
        leadQualityReason,
        lastActivityAt,
        gmailThreadId,
        gmailMessageId,
        emailUnread,
        includeActivityColumns: includeActivity,
      });
      try {
        if (mode === "insert") {
          const inserted = await writeLeadInsert(supabase, payload);
          if (inserted.duplicate) {
            return "__duplicate__";
          }
          return inserted.id;
        }
        await writeLeadUpdate(supabase, ownerId, leadId!, payload);
        return leadId!;
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        if (includeActivity && isMissingLeadColumnError(message)) {
          includeActivity = false;
          continue;
        }
        throw e;
      }
    }
    throw new Error("Lead write failed after column fallback");
  };

  const cachedId = leadCache.get(norm);
  if (cachedId) {
    await applyWrite("update", cachedId);
    stats.leadsUpdated += 1;
    return cachedId;
  }

  const { data: existing, error: selErr } = await supabase
    .from("leads")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("email", norm)
    .maybeSingle();

  if (selErr) {
    throw new Error(`Lead lookup failed: ${selErr.message}`);
  }

  if (existing) {
    const id = (existing as { id: string }).id;
    await applyWrite("update", id);
    stats.leadsUpdated += 1;
    leadCache.set(norm, id);
    return id;
  }

  const insertResult = await applyWrite("insert");
  if (insertResult === "__duplicate__") {
    const { data: again, error: againErr } = await supabase
      .from("leads")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("email", norm)
      .maybeSingle();
    if (againErr || !again) {
      throw new Error(`Lead race recovery failed: ${againErr?.message ?? "no row"}`);
    }
    const id = (again as { id: string }).id;
    await applyWrite("update", id);
    stats.leadsUpdated += 1;
    leadCache.set(norm, id);
    return id;
  }

  stats.leadsCreated += 1;
  leadCache.set(norm, insertResult);
  return insertResult;
}

function latestThreadActivity(msgs: GmailMessageFull[]): { gmailMessageId: string; lastActivityAt: string } {
  let best: GmailMessageFull | undefined;
  let bestT = 0;
  for (const m of msgs) {
    const t = m.internalDate != null ? Number(m.internalDate) : 0;
    if (!best || t >= bestT) {
      best = m;
      bestT = t;
    }
  }
  const at =
    bestT > 0 ? new Date(bestT).toISOString() : new Date().toISOString();
  return { gmailMessageId: best?.id ?? "", lastActivityAt: at };
}

export type GmailSyncIgnoredSample = {
  threadId: string;
  subject: string;
  senderEmail: string;
  senderName: string | null;
  reason: string;
  messageCount: number;
};

export type GmailSyncResult = {
  threadsScanned: number;
  threadsSynced: number;
  emailsScanned: number;
  emailsAccepted: number;
  emailsIgnored: number;
  leadsCreated: number;
  leadsUpdated: number;
  conversationsSaved: number;
  messagesSaved: number;
  ignoredSamples: GmailSyncIgnoredSample[];
};

export async function syncGmailLeadMessages(params: {
  supabase: SupabaseClient;
  ownerId: string;
  accessToken: string;
  googleEmail: string | null;
  refreshToken: string;
  googleClientId: string;
  googleClientSecret: string;
  maxThreads?: number;
}): Promise<GmailSyncResult> {
  const maxThreads = params.maxThreads ?? 50;
  const stats: GmailSyncResult = {
    threadsScanned: 0,
    threadsSynced: 0,
    emailsScanned: 0,
    emailsAccepted: 0,
    emailsIgnored: 0,
    leadsCreated: 0,
    leadsUpdated: 0,
    conversationsSaved: 0,
    messagesSaved: 0,
    ignoredSamples: [],
  };

  const MAX_IGNORED_SAMPLES = 12;

  let conversationsCreated = 0;
  let conversationsUpdated = 0;
  let messagesInserted = 0;
  let messagesUpdated = 0;

  const { data: leads, error: leadsError } = await params.supabase
    .from("leads")
    .select("id,email")
    .eq("owner_id", params.ownerId);

  if (leadsError) {
    throw new Error(`Failed to load leads: ${leadsError.message}`);
  }

  const leadCache = new Map<string, string>();
  for (const row of (leads ?? []) as { id: string; email: string }[]) {
    if (row.email) {
      leadCache.set(row.email.trim().toLowerCase(), row.id);
    }
  }

  const leadStats = { leadsCreated: 0, leadsUpdated: 0 };
  const agentEmail = params.googleEmail?.toLowerCase() ?? null;

  const list = await listGmailThreads(params.accessToken, maxThreads);
  const threadIds = (list.threads ?? []).map((t) => t.id).filter(Boolean);
  stats.threadsScanned = threadIds.length;
  const unreadThreadIds = await listGmailUnreadThreadIds(params.accessToken, Math.max(maxThreads, 200));

  for (const threadId of threadIds) {
    const full = await getGmailThreadFull(params.accessToken, threadId);
    const msgs = full.messages ?? [];
    stats.emailsScanned += msgs.length;

    const firstSubject = (msgs[0] && headerMap(msgs[0]).get("subject")) ?? "(no subject)";

    const primary = pickPrimaryCounterparty(msgs, agentEmail);
    if (!primary) {
      stats.emailsIgnored += msgs.length;
      if (stats.ignoredSamples.length < MAX_IGNORED_SAMPLES) {
        stats.ignoredSamples.push({
          threadId,
          subject: firstSubject,
          senderEmail: "",
          senderName: null,
          reason: "no external sender (only agent or blocklisted addresses)",
          messageCount: msgs.length,
        });
      }
      continue;
    }

    const corpus = buildThreadCorpus(msgs);
    const threadSnippet = full.snippet ?? "";
    const gate = shouldSyncThreadForNexis({
      primarySenderEmail: primary.email,
      primarySenderDisplayName: primary.name,
      firstSubject,
      threadSnippet,
      corpus,
    });
    if (!gate.accept || !gate.leadQualityReason) {
      stats.emailsIgnored += msgs.length;
      if (stats.ignoredSamples.length < MAX_IGNORED_SAMPLES) {
        stats.ignoredSamples.push({
          threadId,
          subject: firstSubject,
          senderEmail: primary.email,
          senderName: primary.name,
          reason: gate.rejectReason ?? "rejected by real-estate filter",
          messageCount: msgs.length,
        });
      }
      if (process.env.NODE_ENV !== "production") {
        console.info("[gmail-sync] ignored thread", {
          threadId,
          subject: firstSubject,
          sender: primary.email,
          reason: gate.rejectReason,
        });
      }
      continue;
    }

    const { data: existingConv, error: convSelErr } = await params.supabase
      .from("conversations")
      .select("id,email_unread")
      .eq("owner_id", params.ownerId)
      .eq("gmail_thread_id", threadId)
      .maybeSingle();

    if (convSelErr) {
      throw new Error(`Conversation lookup failed: ${convSelErr.message}`);
    }

    const hadConversation = Boolean(existingConv);
    const existingConvRow = existingConv as { id: string; email_unread?: boolean | null } | null;

    let existingMsgIds = new Set<string>();
    if (existingConvRow?.id) {
      const { data: existingMsgRows, error: msgSelErr } = await params.supabase
        .from("messages")
        .select("gmail_message_id")
        .eq("conversation_id", existingConvRow.id);

      if (msgSelErr) {
        throw new Error(`Messages lookup failed: ${msgSelErr.message}`);
      }

      existingMsgIds = new Set(
        ((existingMsgRows ?? []) as { gmail_message_id: string }[]).map((r) => r.gmail_message_id),
      );
    }

    const gmailUnread = resolveThreadUnread(threadId, msgs, unreadThreadIds);
    const emailUnread = resolveNexisConversationUnread({
      gmailUnread,
      previouslyReadInNexis: existingConvRow?.email_unread === false,
      hadNewInbound: threadHasNewInbound(msgs, existingMsgIds, agentEmail),
    });

    const activity = latestThreadActivity(msgs);
    const leadId = await upsertLeadForAcceptedThread(
      params.supabase,
      params.ownerId,
      primary.email,
      primary.name,
      gate.leadQualityReason,
      threadId,
      activity.gmailMessageId,
      activity.lastActivityAt,
      emailUnread,
      leadCache,
      leadStats,
    );

    const subject =
      (msgs[0] && headerMap(msgs[0]).get("subject")) ?? full.snippet ?? "(no subject)";

    const convPayload: Record<string, unknown> = {
      owner_id: params.ownerId,
      lead_id: leadId,
      channel: "email",
      subject,
      gmail_thread_id: threadId,
      snippet: full.snippet ?? null,
      email_unread: emailUnread,
      updated_at: new Date().toISOString(),
    };

    let convRow: { id: string } | null = null;
    let convError: { message: string } | null = null;
    {
      const result = await params.supabase
        .from("conversations")
        .upsert(convPayload, { onConflict: "owner_id,gmail_thread_id" })
        .select("id")
        .single();
      convRow = (result.data as { id: string } | null) ?? null;
      convError = result.error;
    }

    if (convError && isMissingConversationColumnError(convError.message)) {
      const { email_unread: _drop, ...withoutUnread } = convPayload;
      const retry = await params.supabase
        .from("conversations")
        .upsert(withoutUnread, { onConflict: "owner_id,gmail_thread_id" })
        .select("id")
        .single();
      convRow = (retry.data as { id: string } | null) ?? null;
      convError = retry.error;
    }

    if (convError || !convRow) {
      throw new Error(`Conversation upsert failed: ${convError?.message ?? "no row"}`);
    }

    await refreshLeadEmailUnread(params.supabase, params.ownerId, leadId);

    if (hadConversation) {
      conversationsUpdated += 1;
    } else {
      conversationsCreated += 1;
    }

    const conversationId = (convRow as { id: string }).id;

    if (existingMsgIds.size === 0) {
      const { data: existingMsgRows, error: msgSelErr } = await params.supabase
        .from("messages")
        .select("gmail_message_id")
        .eq("conversation_id", conversationId);

      if (msgSelErr) {
        throw new Error(`Messages lookup failed: ${msgSelErr.message}`);
      }

      existingMsgIds = new Set(
        ((existingMsgRows ?? []) as { gmail_message_id: string }[]).map((r) => r.gmail_message_id),
      );
    }

    for (const msg of msgs) {
      const headers = headerMap(msg);
      const from = parseEmailAddresses(headers.get("from") ?? "")[0] ?? null;
      const toRaw = headers.get("to") ?? "";
      const ccRaw = headers.get("cc") ?? "";
      const toEmails = [...parseEmailAddresses(toRaw), ...parseEmailAddresses(ccRaw)];
      const direction = guessDirection(headers, agentEmail);
      const bodyText = extractPlainTextBody(msg.payload) || msg.snippet || "";
      const occurredAt = occurredAtIsoFromGmailMessage(msg, headers);

      const headersJson: Record<string, string> = {};
      for (const [k, v] of headers) {
        headersJson[k] = v;
      }

      const hadMessage = existingMsgIds.has(msg.id);

      const { error: msgError } = await params.supabase.from("messages").upsert(
        {
          conversation_id: conversationId,
          gmail_message_id: msg.id,
          direction,
          from_email: from,
          to_emails: toEmails.length ? toEmails : null,
          snippet: msg.snippet ?? null,
          body_text: bodyText,
          headers: headersJson,
          occurred_at: occurredAt,
        },
        { onConflict: "conversation_id,gmail_message_id" },
      );

      if (msgError) {
        throw new Error(`Message upsert failed: ${msgError.message}`);
      }

      if (hadMessage) {
        messagesUpdated += 1;
      } else {
        messagesInserted += 1;
        existingMsgIds.add(msg.id);
      }
    }

    stats.emailsAccepted += msgs.length;
    stats.threadsSynced += 1;
  }

  stats.leadsCreated = leadStats.leadsCreated;
  stats.leadsUpdated = leadStats.leadsUpdated;
  stats.conversationsSaved = conversationsCreated + conversationsUpdated;
  stats.messagesSaved = messagesInserted + messagesUpdated;

  if (process.env.NODE_ENV !== "production") {
    console.info("[gmail-sync] summary", {
      emailsScanned: stats.emailsScanned,
      emailsAccepted: stats.emailsAccepted,
      emailsIgnored: stats.emailsIgnored,
      leadsCreated: stats.leadsCreated,
      leadsUpdated: stats.leadsUpdated,
      messagesSaved: stats.messagesSaved,
      ignoredSampleCount: stats.ignoredSamples.length,
    });
  }

  return stats;
}

export async function syncGmailLeadMessagesLocal(params: {
  ownerId: string;
  accessToken: string;
  googleEmail: string | null;
  maxThreads?: number;
}): Promise<GmailSyncResult> {
  const maxThreads = params.maxThreads ?? 50;
  const stats: GmailSyncResult = {
    threadsScanned: 0,
    threadsSynced: 0,
    emailsScanned: 0,
    emailsAccepted: 0,
    emailsIgnored: 0,
    leadsCreated: 0,
    leadsUpdated: 0,
    conversationsSaved: 0,
    messagesSaved: 0,
    ignoredSamples: [],
  };

  const MAX_IGNORED_SAMPLES = 12;
  let conversationsCreated = 0;
  let conversationsUpdated = 0;
  let messagesInserted = 0;
  let messagesUpdated = 0;

  const {
    buildLocalLeadCache,
    findLocalConversationByThread,
    listLocalMessageIdsForConversation,
    refreshLocalLeadEmailUnread,
    upsertLocalConversation,
    upsertLocalLeadForAcceptedThread,
    upsertLocalMessage,
  } = await import("@/lib/nexis/local-leads-store");

  const leadCache = await buildLocalLeadCache(params.ownerId);
  const leadStats = { leadsCreated: 0, leadsUpdated: 0 };
  const agentEmail = params.googleEmail?.toLowerCase() ?? null;

  const list = await listGmailThreads(params.accessToken, maxThreads);
  const threadIds = (list.threads ?? []).map((t) => t.id).filter(Boolean);
  stats.threadsScanned = threadIds.length;
  const unreadThreadIds = await listGmailUnreadThreadIds(params.accessToken, Math.max(maxThreads, 200));

  for (const threadId of threadIds) {
    const full = await getGmailThreadFull(params.accessToken, threadId);
    const msgs = full.messages ?? [];
    stats.emailsScanned += msgs.length;

    const firstSubject = (msgs[0] && headerMap(msgs[0]).get("subject")) ?? "(no subject)";

    const primary = pickPrimaryCounterparty(msgs, agentEmail);
    if (!primary) {
      stats.emailsIgnored += msgs.length;
      if (stats.ignoredSamples.length < MAX_IGNORED_SAMPLES) {
        stats.ignoredSamples.push({
          threadId,
          subject: firstSubject,
          senderEmail: "",
          senderName: null,
          reason: "no external sender (only agent or blocklisted addresses)",
          messageCount: msgs.length,
        });
      }
      continue;
    }

    const corpus = buildThreadCorpus(msgs);
    const threadSnippet = full.snippet ?? "";
    const gate = shouldSyncThreadForNexis({
      primarySenderEmail: primary.email,
      primarySenderDisplayName: primary.name,
      firstSubject,
      threadSnippet,
      corpus,
    });
    if (!gate.accept || !gate.leadQualityReason) {
      stats.emailsIgnored += msgs.length;
      if (stats.ignoredSamples.length < MAX_IGNORED_SAMPLES) {
        stats.ignoredSamples.push({
          threadId,
          subject: firstSubject,
          senderEmail: primary.email,
          senderName: primary.name,
          reason: gate.rejectReason ?? "rejected by real-estate filter",
          messageCount: msgs.length,
        });
      }
      continue;
    }

    const existingConv = await findLocalConversationByThread(params.ownerId, threadId);
    const existingMsgIds = existingConv
      ? await listLocalMessageIdsForConversation(params.ownerId, existingConv.id)
      : new Set<string>();

    const gmailUnread = resolveThreadUnread(threadId, msgs, unreadThreadIds);
    const emailUnread = resolveNexisConversationUnread({
      gmailUnread,
      previouslyReadInNexis: existingConv?.email_unread === false,
      hadNewInbound: threadHasNewInbound(msgs, existingMsgIds, agentEmail),
    });

    const activity = latestThreadActivity(msgs);
    const leadId = await upsertLocalLeadForAcceptedThread({
      ownerId: params.ownerId,
      email: primary.email,
      displayName: primary.name,
      leadQualityReason: gate.leadQualityReason,
      gmailThreadId: threadId,
      gmailMessageId: activity.gmailMessageId,
      lastActivityAt: activity.lastActivityAt,
      emailUnread,
      leadCache,
      stats: leadStats,
    });

    const subject = (msgs[0] && headerMap(msgs[0]).get("subject")) ?? full.snippet ?? "(no subject)";
    const conv = await upsertLocalConversation({
      ownerId: params.ownerId,
      leadId,
      gmailThreadId: threadId,
      subject,
      snippet: full.snippet ?? null,
      emailUnread,
    });

    await refreshLocalLeadEmailUnread(params.ownerId, leadId);

    if (existingConv) {
      conversationsUpdated += 1;
    } else {
      conversationsCreated += 1;
    }

    for (const msg of msgs) {
      const headers = headerMap(msg);
      const from = parseEmailAddresses(headers.get("from") ?? "")[0] ?? null;
      const toRaw = headers.get("to") ?? "";
      const ccRaw = headers.get("cc") ?? "";
      const toEmails = [...parseEmailAddresses(toRaw), ...parseEmailAddresses(ccRaw)];
      const direction = guessDirection(headers, agentEmail);
      const bodyText = extractPlainTextBody(msg.payload) || msg.snippet || "";
      const occurredAt = occurredAtIsoFromGmailMessage(msg, headers);

      const headersJson: Record<string, string> = {};
      for (const [k, v] of headers) {
        headersJson[k] = v;
      }

      const hadMessage = existingMsgIds.has(msg.id);
      const saved = await upsertLocalMessage({
        ownerId: params.ownerId,
        conversationId: conv.id,
        gmailMessageId: msg.id,
        direction,
        fromEmail: from,
        toEmails: toEmails.length ? toEmails : null,
        snippet: msg.snippet ?? null,
        bodyText,
        headers: headersJson,
        occurredAt,
      });

      if (hadMessage || !saved.created) {
        messagesUpdated += 1;
      } else {
        messagesInserted += 1;
        existingMsgIds.add(msg.id);
      }
    }

    stats.emailsAccepted += msgs.length;
    stats.threadsSynced += 1;
  }

  stats.leadsCreated = leadStats.leadsCreated;
  stats.leadsUpdated = leadStats.leadsUpdated;
  stats.conversationsSaved = conversationsCreated + conversationsUpdated;
  stats.messagesSaved = messagesInserted + messagesUpdated;

  if (process.env.NODE_ENV !== "production") {
    console.info("[gmail-sync-local] summary", {
      emailsScanned: stats.emailsScanned,
      emailsAccepted: stats.emailsAccepted,
      emailsIgnored: stats.emailsIgnored,
      leadsCreated: stats.leadsCreated,
      leadsUpdated: stats.leadsUpdated,
      messagesSaved: stats.messagesSaved,
    });
  }

  return stats;
}

export async function ensureFreshAccessToken(params: {
  ownerId: string;
  connectionRow: {
    access_token: string;
    refresh_token: string;
    token_expires_at: string | null;
  };
  googleClientId: string;
  googleClientSecret: string;
}): Promise<string> {
  const expiresAt = params.connectionRow.token_expires_at
    ? new Date(params.connectionRow.token_expires_at).getTime()
    : 0;
  const bufferMs = 60_000;
  if (expiresAt > Date.now() + bufferMs) {
    return params.connectionRow.access_token;
  }

  const refreshed = await refreshGoogleAccessToken({
    refreshToken: params.connectionRow.refresh_token,
    clientId: params.googleClientId,
    clientSecret: params.googleClientSecret,
  });

  const tokenExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();

  const { updateGmailConnectionTokens } = await import("@/lib/nexis/gmail-connection-store");
  await updateGmailConnectionTokens(params.ownerId, {
    access_token: refreshed.access_token,
    token_expires_at: tokenExpiresAt,
  });

  return refreshed.access_token;
}
