"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { NexisCopy } from "@/components/nexis/nexis-copy";
import type { Lead } from "@/data/leads";
import { replySubjectFromOriginal } from "@/lib/gmail/gmail-reply-mime";
import type { LeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { buildSuggestedEmailReply } from "@/lib/nexis/suggested-email-reply";

function draftStorageKey(leadId: string): string {
  return `nexis-reply-draft-${leadId}`;
}

export type NexisLeadReplyComposerProps = {
  lead: Lead;
  gmailContext: LeadGmailContext | null;
  suggestedBody?: string;
  /** Hide external Gmail thread link (inbox thread view). */
  hideGmailLink?: boolean;
  /** Flat section inside detail-email rail (no outer card chrome). */
  embedded?: boolean;
};

export function NexisLeadReplyComposer({
  lead,
  gmailContext,
  suggestedBody,
  hideGmailLink = false,
  embedded = false,
}: NexisLeadReplyComposerProps) {
  const router = useRouter();
  const defaultBody = suggestedBody ?? buildSuggestedEmailReply(lead);
  const subject = replySubjectFromOriginal(gmailContext?.subject);

  const [body, setBody] = useState(defaultBody);
  const [sendEnabled, setSendEnabled] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setBody(defaultBody);
    setStatus(null);
    if (typeof window === "undefined") {
      return;
    }
    const saved = window.localStorage.getItem(draftStorageKey(lead.id));
    if (saved) {
      setBody(saved);
    }
  }, [lead.id, defaultBody]);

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
      window.localStorage.setItem(draftStorageKey(lead.id), body);
    }
    setStatus({ type: "ok", text: "Draft saved on this device." });
  }, [lead.id, body]);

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
          subject,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string; warning?: string };

      if (!res.ok) {
        setStatus({ type: "err", text: json.error ?? `Send failed (${res.status})` });
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.removeItem(draftStorageKey(lead.id));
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
  }, [body, gmailContext, lead.id, router, sendEnabled, subject]);

  const canSend = Boolean(gmailContext) && sendEnabled === true && !sending;

  const draftFields = (
    <>
      <div className={embedded ? "nexis-lead-reply__head" : "nexis-lead-ws__card-head"}>
        <h2 className={embedded ? "nexis-lead-reply__title" : "nexis-lead-ws__card-title"}>Reply - AI Draft</h2>
        <p className={embedded ? "nexis-lead-reply__sub muted" : "nexis-lead-ws__card-sub muted"}>
          Review and edit, then send from Nexis — never auto-sent.
        </p>
      </div>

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
          <span className="nexis-lead-reply__meta-label">Subject:</span> {subject}
        </p>
      )}

      <textarea
        className={`nexis-lead-ws__textarea${embedded ? " nexis-lead-ws__textarea--fill" : ""}`}
        rows={embedded ? 3 : 8}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-label="Reply AI draft"
        disabled={sending}
      />
    </>
  );

  const actionFooter = (
    <>
      <div className="nexis-lead-reply__actions">
        <button type="button" className="nexis-lead-ws__primary-btn" disabled={!canSend} onClick={() => void sendReply()}>
          {sending ? "Sending…" : "Send Reply"}
        </button>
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
