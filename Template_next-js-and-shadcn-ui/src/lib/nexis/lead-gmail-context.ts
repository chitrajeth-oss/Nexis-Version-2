import { cookies } from "next/headers";

import { NEXIS_OWNER_COOKIE } from "@/lib/nexis/nexis-leads-data";
import { messageIdFromStoredHeaders } from "@/lib/gmail/gmail-reply-mime";
import { checkSupabaseReachable } from "@/lib/nexis/gmail-connection-store";
import { allowLocalLeadsStore, resolveLocalLeadGmailContext } from "@/lib/nexis/local-leads-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type LeadGmailContext = {
  conversationId: string;
  gmailThreadId: string;
  subject: string;
  inReplyTo: string | null;
  references: string | null;
};

export async function resolveLeadGmailContext(leadId: string): Promise<LeadGmailContext | null> {
  const jar = await cookies();
  const ownerId = jar.get(NEXIS_OWNER_COOKIE)?.value;
  if (!ownerId) {
    return null;
  }

  const reachable = await checkSupabaseReachable();
  if (!reachable.ok && allowLocalLeadsStore()) {
    const local = await resolveLocalLeadGmailContext(ownerId, leadId);
    if (!local) {
      return null;
    }
    const inReplyTo = messageIdFromStoredHeaders(local.inboundHeaders);
    return {
      conversationId: local.conversationId,
      gmailThreadId: local.gmailThreadId,
      subject: local.subject,
      inReplyTo,
      references: inReplyTo,
    };
  }

  let supabase: ReturnType<typeof createServerSupabaseClient>;
  try {
    supabase = createServerSupabaseClient();
  } catch {
    return null;
  }

  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .select("id,gmail_thread_id,subject")
    .eq("owner_id", ownerId)
    .eq("lead_id", leadId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (convErr || !conv) {
    if (allowLocalLeadsStore()) {
      const local = await resolveLocalLeadGmailContext(ownerId, leadId);
      if (!local) {
        return null;
      }
      const inReplyTo = messageIdFromStoredHeaders(local.inboundHeaders);
      return {
        conversationId: local.conversationId,
        gmailThreadId: local.gmailThreadId,
        subject: local.subject,
        inReplyTo,
        references: inReplyTo,
      };
    }
    return null;
  }

  const row = conv as { id: string; gmail_thread_id: string; subject: string | null };
  if (!row.gmail_thread_id) {
    return null;
  }

  const { data: msgRows } = await supabase
    .from("messages")
    .select("headers,direction,occurred_at")
    .eq("conversation_id", row.id)
    .order("occurred_at", { ascending: false })
    .limit(20);

  let inReplyTo: string | null = null;
  for (const m of (msgRows ?? []) as { headers: Record<string, string> | null; direction: string }[]) {
    if (m.direction !== "inbound") {
      continue;
    }
    inReplyTo = messageIdFromStoredHeaders(m.headers);
    if (inReplyTo) {
      break;
    }
  }

  return {
    conversationId: row.id,
    gmailThreadId: row.gmail_thread_id,
    subject: row.subject?.trim() || "(no subject)",
    inReplyTo,
    references: inReplyTo,
  };
}
