import { cookies } from "next/headers";

import type { Lead } from "@/data/leads";
import { getLeadById } from "@/data/leads";
import { isLeadEligibleForDashboard } from "@/lib/gmail/gmail-sync-filters";
import { checkSupabaseReachable, getGmailConnection } from "@/lib/nexis/gmail-connection-store";
import {
  applyConversationUnreadToLead,
  mapLeadRowToLead,
  type NexisLeadRow,
  type NexisMsgRow,
} from "@/lib/nexis/nexis-lead-mapper";
import { allowLocalLeadsStore, loadLocalLeadsForDashboard, loadLocalInboxThreads, resolveLocalLeadById } from "@/lib/nexis/local-leads-store";
import { resolveNexisOwnerDisplayName } from "@/lib/nexis/nexis-owner-profile";
import { buildInboxThreadRows, dedupeLeadsByEmail, type InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export { mapLeadRowToLead, type NexisLeadRow, type NexisMsgRow } from "@/lib/nexis/nexis-lead-mapper";

export const NEXIS_OWNER_COOKIE = "nexis_owner_id";

export type NexisLeadsLoadResult = {
  leads: Lead[];
  inboxThreads: InboxThreadRow[];
  ownerId: string | null;
  /** Total rows in `leads` for this owner (any source). */
  supabaseLeadCount: number;
  /** Rows that pass dashboard eligibility after filtering. */
  eligibleLeadCount: number;
  usingMockFallback: boolean;
  loadError: string | null;
  gmailConnected: boolean;
  ownerDisplayName: string | null;
};

type LeadRow = NexisLeadRow;

type MsgRow = NexisMsgRow;

function isMissingColumnError(message: string): boolean {
  return (
    message.includes("lead_quality_reason") ||
    message.includes("lead_source_type") ||
    message.includes("last_activity_at") ||
    message.includes("email_unread") ||
    message.includes("gmail_thread_id") ||
    message.includes("gmail_message_id") ||
    message.includes("does not exist") ||
    message.includes("42703")
  );
}

async function fetchLeadRowsForOwner(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  ownerId: string,
): Promise<{ rows: LeadRow[]; error: string | null }> {
  const fullSelect =
    "id,name,email,phone,source,lead_source_type,lead_quality_reason,last_activity_at,email_unread,updated_at,created_at";

  const { data, error } = await supabase
    .from("leads")
    .select(fullSelect)
    .eq("owner_id", ownerId)
    .order("last_activity_at", { ascending: false, nullsFirst: false })
    .order("updated_at", { ascending: false, nullsFirst: false })
    .limit(200);

  if (!error) {
    return { rows: (data ?? []) as LeadRow[], error: null };
  }

  if (!isMissingColumnError(error.message)) {
    return { rows: [], error: error.message };
  }

  const midSelect =
    "id,name,email,phone,source,lead_source_type,lead_quality_reason,updated_at,created_at";

  const { data: mid, error: midErr } = await supabase
    .from("leads")
    .select(midSelect)
    .eq("owner_id", ownerId)
    .order("updated_at", { ascending: false, nullsFirst: false })
    .limit(200);

  if (!midErr) {
    const rows = ((mid ?? []) as Omit<LeadRow, "last_activity_at">[]).map((r) => ({
      ...r,
      last_activity_at: null,
    }));
    return { rows, error: null };
  }

  if (!isMissingColumnError(midErr.message)) {
    return { rows: [], error: midErr.message };
  }

  const { data: basic, error: basicErr } = await supabase
    .from("leads")
    .select("id,name,email,phone,source,updated_at,created_at")
    .eq("owner_id", ownerId)
    .order("updated_at", { ascending: false, nullsFirst: false })
    .limit(200);

  if (basicErr) {
    return { rows: [], error: basicErr.message };
  }

  const rows = ((basic ?? []) as Omit<LeadRow, "lead_source_type" | "lead_quality_reason" | "last_activity_at">[]).map(
    (r) => ({
      ...r,
      lead_source_type: null,
      lead_quality_reason: null,
      last_activity_at: null,
    }),
  );
  return { rows, error: null };
}

async function loadGmailConnected(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  ownerId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("gmail_connections")
    .select("refresh_token")
    .eq("owner_id", ownerId)
    .maybeSingle();
  const row = data as { refresh_token: string | null } | null;
  return Boolean(row?.refresh_token);
}

async function hydrateLeadsWithMessages(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  eligible: LeadRow[],
): Promise<Lead[]> {
  const leadIds = eligible.map((l) => l.id);

  const { data: convRows, error: cErr } = await supabase
    .from("conversations")
    .select("id,lead_id,email_unread")
    .in("lead_id", leadIds);

  if (cErr) {
    const fallback =
      cErr.message.includes("email_unread") ||
      cErr.message.includes("does not exist") ||
      cErr.message.includes("42703");
    if (!fallback) {
      throw new Error(`conversations: ${cErr.message}`);
    }
    const { data: basicConvRows, error: basicConvErr } = await supabase
      .from("conversations")
      .select("id,lead_id")
      .in("lead_id", leadIds);
    if (basicConvErr) {
      throw new Error(`conversations: ${basicConvErr.message}`);
    }
    return hydrateFromConversations(
      eligible,
      (basicConvRows ?? []) as { id: string; lead_id: string }[],
      supabase,
      new Map(),
    );
  }

  return hydrateFromConversations(
    eligible,
    (convRows ?? []) as { id: string; lead_id: string; email_unread?: boolean | null }[],
    supabase,
    buildConvUnreadMap(convRows as { lead_id: string; email_unread?: boolean | null }[]),
  );
}

function buildConvUnreadMap(convRows: { lead_id: string; email_unread?: boolean | null }[]): Map<string, boolean> {
  const convUnreadByLead = new Map<string, boolean>();
  for (const c of convRows) {
    if (c.email_unread === true) {
      convUnreadByLead.set(c.lead_id, true);
    }
  }
  return convUnreadByLead;
}

async function hydrateFromConversations(
  eligible: LeadRow[],
  convList: { id: string; lead_id: string }[],
  supabase: ReturnType<typeof createServerSupabaseClient>,
  convUnreadByLead: Map<string, boolean>,
): Promise<Lead[]> {
  const leadIds = eligible.map((l) => l.id);
  const convIds = convList.map((c) => c.id);
  const convToLead = new Map<string, string>();
  for (const c of convList) {
    convToLead.set(c.id, c.lead_id);
  }

  const msgsByLead = new Map<string, MsgRow[]>();
  for (const id of leadIds) {
    msgsByLead.set(id, []);
  }

  if (convIds.length > 0) {
    const { data: msgRows, error: mErr } = await supabase
      .from("messages")
      .select("id,gmail_message_id,conversation_id,snippet,body_text,occurred_at,direction,headers,created_at")
      .in("conversation_id", convIds)
      .order("occurred_at", { ascending: true })
      .limit(2500);

    if (mErr) {
      throw new Error(`messages: ${mErr.message}`);
    }

    for (const m of (msgRows ?? []) as MsgRow[]) {
      const leadId = convToLead.get(m.conversation_id);
      if (!leadId) {
        continue;
      }
      const bucket = msgsByLead.get(leadId);
      if (bucket) {
        bucket.push(m);
      }
    }
  }

  return eligible.map((row) =>
    applyConversationUnreadToLead(
      mapLeadRowToLead(row, msgsByLead.get(row.id) ?? []),
      row,
      convUnreadByLead.get(row.id) === true,
    ),
  );
}

async function loadSupabaseInboxThreads(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  eligible: LeadRow[],
): Promise<InboxThreadRow[]> {
  const leadIds = eligible.map((l) => l.id);

  const { data: convRows, error: cErr } = await supabase
    .from("conversations")
    .select("id,lead_id,subject,email_unread")
    .in("lead_id", leadIds);

  if (cErr) {
    const fallback =
      cErr.message.includes("email_unread") ||
      cErr.message.includes("does not exist") ||
      cErr.message.includes("42703");
    if (!fallback) {
      throw new Error(`conversations: ${cErr.message}`);
    }
    const { data: basicConvRows, error: basicConvErr } = await supabase
      .from("conversations")
      .select("id,lead_id,subject")
      .in("lead_id", leadIds);
    if (basicConvErr) {
      throw new Error(`conversations: ${basicConvErr.message}`);
    }
    return buildInboxThreadsFromConversations(eligible, (basicConvRows ?? []) as { id: string; lead_id: string; subject: string | null }[], supabase);
  }

  return buildInboxThreadsFromConversations(
    eligible,
    (convRows ?? []) as { id: string; lead_id: string; subject: string | null; email_unread?: boolean | null }[],
    supabase,
  );
}

async function buildInboxThreadsFromConversations(
  eligible: LeadRow[],
  convList: { id: string; lead_id: string; subject: string | null; email_unread?: boolean | null }[],
  supabase: ReturnType<typeof createServerSupabaseClient>,
): Promise<InboxThreadRow[]> {
  const convIds = convList.map((c) => c.id);
  let messages: MsgRow[] = [];

  if (convIds.length > 0) {
    const { data: msgRows, error: mErr } = await supabase
      .from("messages")
      .select("id,gmail_message_id,conversation_id,snippet,body_text,occurred_at,direction,headers,created_at")
      .in("conversation_id", convIds)
      .order("occurred_at", { ascending: true })
      .limit(2500);

    if (mErr) {
      throw new Error(`messages: ${mErr.message}`);
    }

    messages = (msgRows ?? []) as MsgRow[];
  }

  return buildInboxThreadRows(
    eligible,
    convList.map((c) => ({
      id: c.id,
      leadId: c.lead_id,
      subject: c.subject,
      emailUnread: c.email_unread,
    })),
    messages,
  );
}

async function packageDashboardLoad(
  result: Omit<NexisLeadsLoadResult, "leads" | "inboxThreads" | "ownerDisplayName"> & {
    leads: Lead[];
    inboxThreads: InboxThreadRow[];
    ownerDisplayName?: string | null;
  },
): Promise<NexisLeadsLoadResult> {
  const leads = dedupeLeadsByEmail(result.leads);
  leads.sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());
  const ownerDisplayName =
    result.ownerDisplayName !== undefined
      ? result.ownerDisplayName
      : result.ownerId
        ? await resolveNexisOwnerDisplayName(result.ownerId)
        : null;
  return {
    ...result,
    leads,
    inboxThreads: result.inboxThreads,
    ownerDisplayName,
  };
}

const EMPTY_LOAD: Omit<NexisLeadsLoadResult, "ownerId"> = {
  leads: [],
  inboxThreads: [],
  supabaseLeadCount: 0,
  eligibleLeadCount: 0,
  usingMockFallback: false,
  loadError: null,
  gmailConnected: false,
  ownerDisplayName: null,
};

/**
 * Load dashboard leads from Supabase for the current browser owner.
 * Never uses mock data when an owner cookie is present.
 */
export async function loadNexisLeadsForDashboard(): Promise<NexisLeadsLoadResult> {
  const jar = await cookies();
  const ownerId = jar.get(NEXIS_OWNER_COOKIE)?.value ?? null;

  if (!ownerId) {
    return {
      ...EMPTY_LOAD,
      ownerId: null,
    };
  }

  const { connection } = await getGmailConnection(ownerId);
  const gmailConnected = Boolean(connection?.refresh_token);

  const reachable = await checkSupabaseReachable();
  if (!reachable.ok && allowLocalLeadsStore()) {
    const local = await loadLocalLeadsForDashboard(ownerId);
    const inboxThreads = await loadLocalInboxThreads(ownerId);
    return await packageDashboardLoad({
      leads: local.leads,
      inboxThreads,
      ownerId,
      supabaseLeadCount: local.supabaseLeadCount,
      eligibleLeadCount: local.eligibleLeadCount,
      usingMockFallback: false,
      loadError: null,
      gmailConnected,
    });
  }

  let supabase: ReturnType<typeof createServerSupabaseClient>;
  try {
    supabase = createServerSupabaseClient();
  } catch (e) {
    const message = e instanceof Error ? e.message : "Supabase client unavailable";
    if (allowLocalLeadsStore()) {
      const local = await loadLocalLeadsForDashboard(ownerId);
      const inboxThreads = await loadLocalInboxThreads(ownerId);
      return await packageDashboardLoad({
        leads: local.leads,
        inboxThreads,
        ownerId,
        supabaseLeadCount: local.supabaseLeadCount,
        eligibleLeadCount: local.eligibleLeadCount,
        usingMockFallback: false,
        loadError: null,
        gmailConnected,
      });
    }
    return {
      ...EMPTY_LOAD,
      ownerId,
      loadError: message,
    };
  }

  const gmailConnectedFromDb = await loadGmailConnected(supabase, ownerId);
  const gmailConnectedResolved = gmailConnected || gmailConnectedFromDb;
  const { rows, error: fetchError } = await fetchLeadRowsForOwner(supabase, ownerId);

  if (fetchError) {
    if (allowLocalLeadsStore()) {
      const local = await loadLocalLeadsForDashboard(ownerId);
      const inboxThreads = await loadLocalInboxThreads(ownerId);
      return await packageDashboardLoad({
        leads: local.leads,
        inboxThreads,
        ownerId,
        supabaseLeadCount: local.supabaseLeadCount,
        eligibleLeadCount: local.eligibleLeadCount,
        usingMockFallback: false,
        loadError: null,
        gmailConnected: gmailConnectedResolved,
      });
    }
    return {
      ...EMPTY_LOAD,
      ownerId,
      loadError: fetchError,
      gmailConnected: gmailConnectedResolved,
    };
  }

  const supabaseLeadCount = rows.length;
  const eligible = rows.filter((row) => isLeadEligibleForDashboard(row));
  const eligibleLeadCount = eligible.length;

  if (eligibleLeadCount === 0) {
    return {
      ...EMPTY_LOAD,
      ownerId,
      supabaseLeadCount,
      gmailConnected: gmailConnectedResolved,
    };
  }

  try {
    const [leads, inboxThreads] = await Promise.all([
      hydrateLeadsWithMessages(supabase, eligible),
      loadSupabaseInboxThreads(supabase, eligible),
    ]);
    return await packageDashboardLoad({
      leads,
      inboxThreads,
      ownerId,
      supabaseLeadCount,
      eligibleLeadCount,
      usingMockFallback: false,
      loadError: null,
      gmailConnected: gmailConnectedResolved,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load messages";
    return await packageDashboardLoad({
      leads: eligible.map((row) => mapLeadRowToLead(row, [])),
      inboxThreads: [],
      ownerId,
      supabaseLeadCount,
      eligibleLeadCount,
      usingMockFallback: false,
      loadError: message,
      gmailConnected: gmailConnectedResolved,
    });
  }
}

/** @deprecated Use loadNexisLeadsForDashboard — kept for callers that only need Lead[]. */
export async function getNexisLeadsWithFallback(): Promise<Lead[]> {
  const result = await loadNexisLeadsForDashboard();
  return result.leads;
}

/** Supabase lead by id for current owner (numeric mock ids only when no owner cookie). */
export async function resolveNexisLeadById(id: string): Promise<Lead | undefined> {
  const jar = await cookies();
  const ownerId = jar.get(NEXIS_OWNER_COOKIE)?.value;

  if (!ownerId) {
    return getLeadById(id);
  }

  const reachable = await checkSupabaseReachable();
  if (!reachable.ok && allowLocalLeadsStore()) {
    return resolveLocalLeadById(ownerId, id);
  }

  let supabase: ReturnType<typeof createServerSupabaseClient>;
  try {
    supabase = createServerSupabaseClient();
  } catch {
    if (allowLocalLeadsStore()) {
      return resolveLocalLeadById(ownerId, id);
    }
    return undefined;
  }

  const { rows, error } = await fetchLeadRowsForOwner(supabase, ownerId);
  if (error) {
    if (allowLocalLeadsStore()) {
      return resolveLocalLeadById(ownerId, id);
    }
    return undefined;
  }

  const row = rows.find((r) => r.id === id);
  if (!row || !isLeadEligibleForDashboard(row)) {
    if (allowLocalLeadsStore()) {
      return resolveLocalLeadById(ownerId, id);
    }
    return undefined;
  }

  try {
    const [lead] = await hydrateLeadsWithMessages(supabase, [row]);
    return lead;
  } catch {
    return mapLeadRowToLead(row, []);
  }
}
