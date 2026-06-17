import type { SupabaseClient } from "@supabase/supabase-js";

import { allowLocalLeadsStore, markLocalThreadRead } from "@/lib/nexis/local-leads-store";
import { checkSupabaseReachable } from "@/lib/nexis/gmail-connection-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/** Keep Nexis read state unless Gmail sync finds a new inbound message in the thread. */
export function resolveNexisConversationUnread(params: {
  gmailUnread: boolean;
  previouslyReadInNexis: boolean;
  hadNewInbound: boolean;
}): boolean {
  if (params.hadNewInbound) {
    return params.gmailUnread;
  }
  if (params.previouslyReadInNexis) {
    return false;
  }
  return params.gmailUnread;
}

async function markSupabaseThreadRead(
  supabase: SupabaseClient,
  ownerId: string,
  leadId: string,
  gmailMessageId?: string | null,
): Promise<boolean> {
  const conversationIds = new Set<string>();

  if (gmailMessageId) {
    const { data: msgRow, error: msgErr } = await supabase
      .from("messages")
      .select("conversation_id")
      .eq("gmail_message_id", gmailMessageId)
      .maybeSingle();

    if (msgErr) {
      throw new Error(`messages: ${msgErr.message}`);
    }

    if (msgRow?.conversation_id) {
      conversationIds.add(msgRow.conversation_id as string);
    }
  }

  if (conversationIds.size === 0) {
    const { data: convRows, error: convErr } = await supabase
      .from("conversations")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("lead_id", leadId)
      .eq("email_unread", true);

    if (convErr) {
      if (convErr.message.includes("email_unread") || convErr.message.includes("42703")) {
        return false;
      }
      throw new Error(`conversations: ${convErr.message}`);
    }

    for (const row of convRows ?? []) {
      conversationIds.add((row as { id: string }).id);
    }
  }

  if (conversationIds.size === 0) {
    return false;
  }

  const { error: updateErr } = await supabase
    .from("conversations")
    .update({ email_unread: false })
    .in("id", [...conversationIds]);

  if (updateErr) {
    if (updateErr.message.includes("email_unread") || updateErr.message.includes("42703")) {
      return false;
    }
    throw new Error(`conversations update: ${updateErr.message}`);
  }

  const { data: unreadRows, error: unreadErr } = await supabase
    .from("conversations")
    .select("email_unread")
    .eq("lead_id", leadId);

  if (unreadErr && !unreadErr.message.includes("email_unread")) {
    throw new Error(`conversations unread lookup: ${unreadErr.message}`);
  }

  const leadUnread = ((unreadRows ?? []) as { email_unread?: boolean | null }[]).some(
    (row) => row.email_unread === true,
  );

  const { error: leadErr } = await supabase
    .from("leads")
    .update({ email_unread: leadUnread })
    .eq("id", leadId)
    .eq("owner_id", ownerId);

  if (leadErr && !leadErr.message.includes("email_unread")) {
    throw new Error(`leads update: ${leadErr.message}`);
  }

  return true;
}

export async function markThreadReadForOwner(
  ownerId: string,
  leadId: string,
  gmailMessageId?: string | null,
): Promise<boolean> {
  let marked = false;

  if (allowLocalLeadsStore()) {
    marked = (await markLocalThreadRead(ownerId, leadId, gmailMessageId)) || marked;
  }

  const reachable = await checkSupabaseReachable();
  if (!reachable.ok) {
    return marked;
  }

  let supabase: ReturnType<typeof createServerSupabaseClient>;
  try {
    supabase = createServerSupabaseClient();
  } catch {
    return marked;
  }

  try {
    marked = (await markSupabaseThreadRead(supabase, ownerId, leadId, gmailMessageId)) || marked;
    return marked;
  } catch {
    if (!marked && allowLocalLeadsStore()) {
      return markLocalThreadRead(ownerId, leadId, gmailMessageId);
    }
    if (!marked) {
      throw new Error("mark_thread_read_failed");
    }
    return marked;
  }
}
