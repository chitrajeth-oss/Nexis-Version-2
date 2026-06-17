import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { buildGmailReplyMime, replySubjectFromOriginal } from "@/lib/gmail/gmail-reply-mime";
import { GMAIL_LEAD_SOURCE, GMAIL_LEAD_SOURCE_TYPE } from "@/lib/gmail/gmail-sync-filters";
import { ensureFreshAccessToken } from "@/lib/gmail/gmail-sync";
import { getGmailConnection } from "@/lib/nexis/gmail-connection-store";
import { encodeBase64UrlUtf8, sendGmailRawMessage } from "@/lib/gmail/google-api";
import { hasGmailSendScope } from "@/lib/gmail/scopes";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const OWNER_COOKIE = "nexis_owner_id";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

type SendReplyBody = {
  lead_id?: string;
  conversation_id?: string;
  body?: string;
  subject?: string;
};

export async function POST(request: Request) {
  try {
    const jar = await cookies();
    const ownerId = jar.get(OWNER_COOKIE)?.value;
    if (!ownerId) {
      return NextResponse.json({ error: "Not linked: open Settings and connect Gmail from this browser." }, { status: 401 });
    }

    const payload = (await request.json()) as SendReplyBody;
    const bodyText = payload.body?.trim();
    if (!bodyText) {
      return NextResponse.json({ error: "Reply body is required." }, { status: 400 });
    }
    if (!payload.lead_id && !payload.conversation_id) {
      return NextResponse.json({ error: "lead_id or conversation_id is required." }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    const { connection } = await getGmailConnection(ownerId);

    if (!connection?.refresh_token) {
      return NextResponse.json({ error: "Gmail is not connected." }, { status: 400 });
    }

    if (!hasGmailSendScope(connection.scope)) {
      return NextResponse.json(
        { error: "Gmail send permission missing. Reconnect Gmail in Settings to enable sending replies." },
        { status: 403 },
      );
    }

    const clientId = requireEnv("GOOGLE_CLIENT_ID");
    const clientSecret = requireEnv("GOOGLE_CLIENT_SECRET");

    const accessToken = await ensureFreshAccessToken({
      ownerId,
      connectionRow: connection,
      googleClientId: clientId,
      googleClientSecret: clientSecret,
    });

    const agentEmail = connection.google_email?.trim().toLowerCase();
    if (!agentEmail) {
      return NextResponse.json({ error: "Connected Gmail address is unknown. Reconnect Gmail in Settings." }, { status: 400 });
    }

    let conversationId = payload.conversation_id;
    let leadId = payload.lead_id;
    let gmailThreadId: string | null = null;
    let threadSubject: string | null = null;
    let inReplyTo: string | null = null;
    let references: string | null = null;

    if (conversationId) {
      const { data: conv, error } = await supabase
        .from("conversations")
        .select("id,lead_id,gmail_thread_id,subject")
        .eq("owner_id", ownerId)
        .eq("id", conversationId)
        .maybeSingle();
      if (error || !conv) {
        return NextResponse.json({ error: "Conversation not found for this lead." }, { status: 404 });
      }
      const c = conv as { id: string; lead_id: string; gmail_thread_id: string; subject: string | null };
      leadId = leadId ?? c.lead_id;
      gmailThreadId = c.gmail_thread_id;
      threadSubject = c.subject;
      conversationId = c.id;
    } else if (leadId) {
      const { data: conv, error } = await supabase
        .from("conversations")
        .select("id,gmail_thread_id,subject")
        .eq("owner_id", ownerId)
        .eq("lead_id", leadId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error || !conv) {
        return NextResponse.json({ error: "No Gmail thread found for this lead. Sync Gmail first." }, { status: 404 });
      }
      const c = conv as { id: string; gmail_thread_id: string; subject: string | null };
      conversationId = c.id;
      gmailThreadId = c.gmail_thread_id;
      threadSubject = c.subject;
    }

    if (!leadId || !conversationId || !gmailThreadId) {
      return NextResponse.json({ error: "Could not resolve Gmail thread for this lead." }, { status: 404 });
    }

    const { data: leadRow, error: leadErr } = await supabase
      .from("leads")
      .select("id,email,name")
      .eq("owner_id", ownerId)
      .eq("id", leadId)
      .maybeSingle();

    if (leadErr || !leadRow) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const lead = leadRow as { id: string; email: string; name: string | null };
    const toEmail = lead.email.trim().toLowerCase();

    const { data: inboundMsgs } = await supabase
      .from("messages")
      .select("headers,direction")
      .eq("conversation_id", conversationId)
      .eq("direction", "inbound")
      .order("occurred_at", { ascending: false })
      .limit(5);

    for (const m of (inboundMsgs ?? []) as { headers: Record<string, string> | null }[]) {
      const mid = m.headers?.["Message-ID"] ?? m.headers?.["Message-Id"] ?? m.headers?.["message-id"];
      if (mid?.trim()) {
        inReplyTo = mid.trim();
        references = inReplyTo;
        break;
      }
      if (m.headers) {
        for (const [k, v] of Object.entries(m.headers)) {
          if (k.toLowerCase() === "message-id" && v?.trim()) {
            inReplyTo = v.trim();
            references = inReplyTo;
            break;
          }
        }
      }
      if (inReplyTo) {
        break;
      }
    }

    const subject =
      payload.subject?.trim() || replySubjectFromOriginal(threadSubject ?? undefined);

    const mime = buildGmailReplyMime({
      fromEmail: agentEmail,
      toEmail,
      subject,
      body: bodyText,
      inReplyTo,
      references,
    });

    const sent = await sendGmailRawMessage(accessToken, {
      raw: encodeBase64UrlUtf8(mime),
      threadId: gmailThreadId,
    });

    const now = new Date().toISOString();

    const leadUpdateFull: Record<string, unknown> = {
      source: GMAIL_LEAD_SOURCE,
      lead_source_type: GMAIL_LEAD_SOURCE_TYPE,
      updated_at: now,
      last_activity_at: now,
      gmail_thread_id: gmailThreadId,
      gmail_message_id: sent.id,
    };
    const leadUpdateBasic: Record<string, unknown> = {
      source: GMAIL_LEAD_SOURCE,
      lead_source_type: GMAIL_LEAD_SOURCE_TYPE,
      updated_at: now,
    };

    let leadUpd = await supabase.from("leads").update(leadUpdateFull).eq("id", leadId).eq("owner_id", ownerId);
    if (leadUpd.error?.message?.includes("does not exist") || leadUpd.error?.message?.includes("42703")) {
      leadUpd = await supabase.from("leads").update(leadUpdateBasic).eq("id", leadId).eq("owner_id", ownerId);
    }
    if (leadUpd.error) {
      return NextResponse.json({ error: `Lead update failed: ${leadUpd.error.message}` }, { status: 500 });
    }

    const { error: msgErr } = await supabase.from("messages").upsert(
      {
        conversation_id: conversationId,
        gmail_message_id: sent.id,
        direction: "outbound",
        from_email: agentEmail,
        to_emails: [toEmail],
        snippet: bodyText.slice(0, 240),
        body_text: bodyText,
        headers: {
          Subject: subject,
          From: agentEmail,
          To: toEmail,
          ...(inReplyTo ? { "In-Reply-To": inReplyTo } : {}),
        },
        occurred_at: now,
      },
      { onConflict: "conversation_id,gmail_message_id" },
    );

    if (msgErr) {
      return NextResponse.json(
        {
          ok: true,
          warning: `Reply sent via Gmail but failed to save locally: ${msgErr.message}`,
          gmailMessageId: sent.id,
        },
        { status: 200 },
      );
    }

    await supabase
      .from("conversations")
      .update({ updated_at: now, snippet: bodyText.slice(0, 240) })
      .eq("id", conversationId)
      .eq("owner_id", ownerId);

    return NextResponse.json({
      ok: true,
      message: "Reply sent via Gmail.",
      gmailMessageId: sent.id,
      threadId: sent.threadId,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Send failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
