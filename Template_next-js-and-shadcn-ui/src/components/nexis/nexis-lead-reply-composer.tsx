"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { NexisCopy } from "@/components/nexis/nexis-copy";
import type { Lead, Message } from "@/data/leads";
import { parseEmailContent } from "@/lib/nexis/email-message-view";
import type { LeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { readReplyTemplate } from "@/lib/nexis/reply-template";
import { buildSuggestedEmailReply, suggestedReplySubject } from "@/lib/nexis/suggested-email-reply";

function draftStorageKey(leadId: string, messageId?: string | null): string {
  return messageId ? `nexis-reply-draft-${leadId}-${messageId}` : `nexis-reply-draft-${leadId}`;
}

export type NexisLeadReplyComposerProps = {
  lead: Lead;
  gmailContext: LeadGmailContext | null;
  replyToMessage?: Message | null;
  suggestedBody?: string;
  replySubject?: string;
  /** Reply to selected thread, or compose a new email to the contact. */
  variant?: "reply" | "new";
  /** Hide external Gmail thread link (inbox thread view). */
  hideGmailLink?: boolean;
  /** Flat section inside detail-email rail (no outer card chrome). */
  embedded?: boolean;
};

function newEmailBody(lead: Lead): string {
  const first = lead.name.trim().split(/\s+/)[0] || "there";
  return `Hi ${first},\n\n\n\nBest,\nAgent`;
}

export function NexisLeadReplyComposer({
  lead,
  gmailContext,
  replyToMessage = null,
  suggestedBody,
  replySubject,
  variant = "reply",
  hideGmailLink = false,
  embedded = false,
}: NexisLeadReplyComposerProps) {
  const router = useRouter();
  const isNewEmail = variant === "new";
  const defaultBody = isNewEmail ? newEmailBody(lead) : (suggestedBody ?? buildSuggestedEmailReply(lead, replyToMessage));
  const replyLineSubject = replySubject ?? suggestedReplySubject(replyToMessage, gmailContext?.subject);
  const draftKey = isNewEmail ? `nexis-new-email-draft-${lead.id}` : draftStorageKey(lead.id, replyToMessage?.id);

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState(defaultBody);
  const [drafting, setDrafting] = useState(false);
  const [sendEnabled, setSendEnabled] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setStatus(null);
    if (typeof window === "undefined") {
      return;
    }

    const saved = window.localStorage.getItem(draftKey);
    if (saved) {
      if (isNewEmail) {
        try {
          const parsed = JSON.parse(saved) as { subject?: string; body?: string };
          setSubject(parsed.subject ?? "");
          setBody(parsed.body ?? defaultBody);
        } catch {
          setSubject("");
          setBody(saved);
        }
      } else {
        setBody(saved);
      }
      return;
    }

    if (isNewEmail) {
      setSubject("");
      setBody(defaultBody);
      return;
    }

    setBody(defaultBody);

    if (!replyToMessage) {
      return;
    }

    const { subject: emailSubject, body: emailBody } = parseEmailContent(replyToMessage);
    let cancelled = false;
    setDrafting(true);

    void (async () => {
      try {
        const res = await fetch("/api/nexis/ai-draft", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadName: lead.name,
            propertyInterest: lead.propertyInterest,
            stage: lead.stage,
            subject: emailSubject,
            inboundBody: emailBody,
            agentTemplate: readReplyTemplate(),
          }),
        });
        const json = (await res.json()) as { draft?: string; error?: string };
        if (!cancelled && json.draft?.trim()) {
          setBody(json.draft.trim());
        }
      } catch {
        /* keep defaultBody fallback */
      } finally {
        if (!cancelled) {
          setDrafting(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [draftKey, defaultBody, isNewEmail, lead.name, lead.propertyInterest, lead.stage, replyToMessage, variant]);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/gmail/status", { credentials: "include" });
        const json = (await res.json()) as { sendEnabled?: boolean };
        setSendEnabled(Boolean(json.sendEnabled));
      } catch {
        setSendEnabled(false);
      }
    })();
  }, []);

  const saveDraft = useCallback(() => {
    if (typeof window !== "undefined") {
      if (isNewEmail) {
        window.localStorage.setItem(draftKey, JSON.stringify({ subject, body }));
      } else {
        window.localStorage.setItem(draftKey, body);
      }
    }
    setStatus({ type: "ok", text: "Draft saved on this device." });
  }, [body, draftKey, isNewEmail, subject]);

  const sendNewEmail = useCallback(() => {
    const params = new URLSearchParams();
    if (subject.trim()) {
      params.set("subject", subject);
    }
    if (body.trim()) {
      params.set("body", body);
    }
    const query = params.toString();
    const mailto = query ? `mailto:${lead.email}?${query}` : `mailto:${lead.email}`;
    const anchor = document.createElement("a");
    anchor.href = mailto;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setStatus({ type: "ok", text: "Opening your email app to send." });
  }, [body, lead.email, subject]);

  const sendReply = useCallback(async () => {
    if (!gmailContext) {
      setStatus({ type: "err", text: "No Gmail thread for this lead. Sync Gmail in Settings first." });
      return;
    }
    if (!sendEnabled) {
      setStatus({
        type: "err",
        text: "Reconnect Gmail to enable reply sending.",
      });
      return;
    }

    setSending(true);
    setStatus(null);
    const textToSend = body;

    try {
      const res = await fetch("/api/gmail/send-reply", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_id: lead.id,
          conversation_id: gmailContext.conversationId,
          body: textToSend,
          subject: replyLineSubject,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string; warning?: string };

      if (!res.ok) {
        setStatus({ type: "err", text: json.error ?? `Send failed (${res.status})` });
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.removeItem(draftKey);
      }
      setStatus({
        type: "ok",
        text: json.warning ? `${json.message ?? "Reply sent via Gmail."} ${json.warning}` : (json.message ?? "Reply sent via Gmail."),
      });
      router.refresh();
    } catch (e) {
      setStatus({ type: "err", text: e instanceof Error ? e.message : "Send request failed." });
    } finally {
      setSending(false);
    }
  }, [body, draftKey, gmailContext, lead.id, replyLineSubject, router, sendEnabled]);

  const canSendReply = Boolean(gmailContext) && sendEnabled === true && !sending;
  const canSendNew = Boolean(lead.email.trim()) && Boolean(body.trim()) && !sending;

  const draftFields = (
    <>
      <div className={embedded ? "nexis-lead-reply__head" : "nexis-lead-ws__card-head"}>
        <h2 className={embedded ? "nexis-lead-reply__title" : "nexis-lead-ws__card-title"}>
          {isNewEmail ? "Compose" : "Reply - AI Draft"}
        </h2>
        <p className={embedded ? "nexis-lead-reply__sub muted" : "nexis-lead-ws__card-sub muted"}>
          {isNewEmail
            ? `New email to ${lead.name}`
            : drafting
              ? "AI Agent is drafting a custom reply…"
              : "Review and edit, then send from Nexis — never auto-sent."}
        </p>
      </div>

      {isNewEmail ? (
        <>
          <p className="muted nexis-lead-reply__meta">
            <span className="nexis-lead-reply__meta-label">To:</span> {lead.name} &lt;{lead.email}&gt;
          </p>
          <label className="nexis-lead-compose__field">
            <span className="nexis-lead-compose__label muted">Subject</span>
            <input
              type="text"
              className="nexis-lead-compose__subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Email subject"
              aria-label="Email subject"
              disabled={sending}
            />
          </label>
        </>
      ) : (
        <>
          {sendEnabled === false ? (
            <p className="nexis-lead-reply__warn">
              Reconnect Gmail to enable reply sending.{" "}
              <Link href="/settings" className="link-teal">
                Settings
              </Link>
            </p>
          ) : null}

          {!gmailContext ? (
            <p className="muted nexis-lead-reply__hint">No synced Gmail thread yet. Use Settings → Sync Gmail, then return here.</p>
          ) : (
            <p className="muted nexis-lead-reply__meta">
              <span className="nexis-lead-reply__meta-label">Subject:</span> {replyLineSubject}
            </p>
          )}
        </>
      )}

      <textarea
        className={`nexis-lead-ws__textarea${embedded ? " nexis-lead-ws__textarea--fill" : ""}`}
        rows={embedded ? 3 : 8}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-label={isNewEmail ? "New email body" : "Reply AI draft"}
        disabled={sending || (!isNewEmail && drafting)}
        placeholder={isNewEmail ? "Write your message…" : undefined}
      />
    </>
  );

  const actionFooter = (
    <>
      <div className="nexis-lead-reply__actions">
        {isNewEmail ? (
          <button type="button" className="nexis-lead-ws__primary-btn" disabled={!canSendNew} onClick={sendNewEmail}>
            Send email
          </button>
        ) : (
          <button type="button" className="nexis-lead-ws__primary-btn" disabled={!canSendReply} onClick={() => void sendReply()}>
            {sending ? "Sending…" : "Send Reply"}
          </button>
        )}
        <button type="button" className="nexis-lead-ws__ghost-btn" disabled={sending} onClick={saveDraft}>
          Save Draft
        </button>
        <NexisCopy text={body} label="Copy" />
      </div>

      {status ? (
        <p
          className={
            status.type === "ok"
              ? "nexis-lead-reply__status nexis-lead-reply__status--ok"
              : "nexis-lead-reply__status nexis-lead-reply__status--err"
          }
          role="status"
        >
          {status.text}
        </p>
      ) : null}
    </>
  );

  return (
    <section className={embedded ? "nexis-lead-reply nexis-lead-reply--embedded" : "nexis-lead-ws__card"}>
      {embedded ? <div className="nexis-lead-reply__body">{draftFields}</div> : draftFields}

      {embedded ? <div className="nexis-lead-reply__footer">{actionFooter}</div> : actionFooter}
    </section>
  );
}
