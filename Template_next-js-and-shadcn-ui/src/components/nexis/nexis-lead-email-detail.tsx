"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { NexisLeadDetailRail } from "@/components/nexis/nexis-lead-detail-rail";
import { NexisMarkThreadRead } from "@/components/nexis/nexis-mark-thread-read";
import { NexisPanelBackButton } from "@/components/nexis/nexis-panel-back-button";
import type { Lead, Message } from "@/data/leads";
import { formatGmailDetailTimestamp } from "@/lib/nexis/contacts-view";
import { parseEmailContent } from "@/lib/nexis/email-message-view";
import type { LeadGmailContext } from "@/lib/nexis/lead-gmail-context";

function IconContactSilhouette() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="8.5" r="3.5" fill="#94a3b8" />
      <path d="M5 19.5c0-3.5 3.1-6.5 7-6.5s7 3 7 6.5" fill="#94a3b8" />
    </svg>
  );
}

function IconReply() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 17 4 12l5-5" />
      <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
    </svg>
  );
}

function IconForward() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M14 8l5 4-5 4v-3H8a4 4 0 000 8h1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconMoreVertical() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="12" cy="5" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="12" cy="19" r="1.75" />
    </svg>
  );
}

function focusReplyComposer() {
  const section = document.getElementById("nexis-reply-draft");
  section?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  const textarea = section?.querySelector("textarea");
  if (textarea instanceof HTMLTextAreaElement) {
    window.setTimeout(() => textarea.focus(), 280);
  }
}

function buildForwardBody(params: {
  subject: string;
  senderName: string;
  senderEmail: string;
  timestampLabel: string;
  body: string;
}): string {
  return [
    "---------- Forwarded message ---------",
    `From: ${params.senderName} <${params.senderEmail}>`,
    `Date: ${params.timestampLabel}`,
    `Subject: ${params.subject}`,
    "",
    params.body,
  ].join("\n");
}

export function NexisLeadEmailDetail({
  lead,
  message,
  gmailContext = null,
}: {
  lead: Lead;
  message: Message;
  gmailContext?: LeadGmailContext | null;
}) {
  const router = useRouter();
  const menuId = useId();
  const moreRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const { subject, body } = parseEmailContent(message);
  const isLead = message.from === "lead";
  const senderName = isLead ? lead.name : "You";
  const senderEmail = isLead ? lead.email : "me";

  const timestamp = useMemo(() => formatGmailDetailTimestamp(message.timestamp), [message.timestamp]);

  const forwardSubject = subject.toLowerCase().startsWith("fwd:") ? subject : `Fwd: ${subject}`;

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!moreRef.current?.contains(event.target as Node)) {
        closeMenu();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [closeMenu, menuOpen]);

  const handleReply = useCallback(() => {
    closeMenu();
    focusReplyComposer();
  }, [closeMenu]);

  const handleForward = useCallback(() => {
    closeMenu();
    const forwardBody = buildForwardBody({
      subject,
      senderName,
      senderEmail,
      timestampLabel: timestamp.label,
      body,
    });
    const mailto = `mailto:?subject=${encodeURIComponent(forwardSubject)}&body=${encodeURIComponent(forwardBody)}`;
    window.location.href = mailto;
  }, [body, closeMenu, forwardSubject, senderEmail, senderName, subject, timestamp.label]);

  const handleDownload = useCallback(() => {
    closeMenu();
    const fileBody = [
      `Subject: ${subject}`,
      `From: ${senderName} <${senderEmail}>`,
      `To: ${isLead ? "me" : lead.name}`,
      `Date: ${timestamp.label}`,
      "",
      body,
    ].join("\n");
    const blob = new Blob([fileBody], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = subject.replace(/[^\w\s-]/g, "").trim().slice(0, 48) || "message";
    anchor.href = url;
    anchor.download = `${safeName}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [body, closeMenu, isLead, lead.name, senderEmail, senderName, subject, timestamp.label]);

  const handlePrint = useCallback(() => {
    closeMenu();
    window.print();
  }, [closeMenu]);

  const handleDelete = useCallback(() => {
    closeMenu();
    router.push("/inbox");
  }, [closeMenu, router]);

  const runMenuAction = (action: () => void) => {
    action();
  };

  return (
    <div className="nexis-detail-email-page nexis-main-tint">
      <NexisMarkThreadRead leadId={lead.id} gmailMessageId={message.id} />

      <div className="nexis-detail-email-layout nexis-detail-email-layout--reply-focus">
        <section
          className="nexis-contacts__panel card nexis-detail-email-panel__main-panel nexis-detail-email-panel__main-panel--gmail"
          aria-label="Email message"
        >
          <article className="nexis-detail-email-panel__mail nexis-detail-email-panel__mail--gmail">
            <div className="nexis-detail-email-panel__mail-subject-row">
              <h1 className="nexis-detail-email-panel__mail-subject">{subject}</h1>
              <NexisPanelBackButton />
            </div>

            <div className="nexis-detail-email-panel__mail-meta">
              <div className="nexis-detail-email-panel__mail-from">
                <span className="nexis-detail-email-panel__sender-avatar nexis-detail-email-panel__sender-avatar--silhouette" aria-hidden>
                  <IconContactSilhouette />
                </span>
                <div className="nexis-detail-email-panel__sender-text">
                  <div className="nexis-detail-email-panel__sender-line">
                    <span className="nexis-detail-email-panel__sender-name">{senderName}</span>
                    <span className="nexis-detail-email-panel__sender-email muted">&lt;{senderEmail}&gt;</span>
                  </div>
                  <div className="nexis-detail-email-panel__to-line muted">
                    to {isLead ? "me" : lead.name}
                  </div>
                </div>
              </div>

              <div className="nexis-detail-email-panel__mail-meta-actions">
                <time className="nexis-detail-email-panel__mail-date" dateTime={new Date(message.timestamp).toISOString()}>
                  {timestamp.label}
                  {timestamp.relative ? (
                    <span className="nexis-detail-email-panel__mail-date-relative"> ({timestamp.relative})</span>
                  ) : null}
                </time>
                <div className="nexis-detail-email-panel__mail-toolbar">
                  <button
                    type="button"
                    className="nexis-detail-email-panel__tool-btn"
                    aria-label="Reply"
                    title="Reply"
                    onClick={handleReply}
                  >
                    <IconReply />
                  </button>
                  <div className="nexis-detail-email-panel__more-wrap" ref={moreRef}>
                    <button
                      type="button"
                      className="nexis-detail-email-panel__tool-btn"
                      aria-label="More email actions"
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      aria-controls={menuId}
                      title="More"
                      onClick={() => setMenuOpen((open) => !open)}
                    >
                      <IconMoreVertical />
                    </button>
                    {menuOpen ? (
                      <div id={menuId} className="nexis-detail-email-panel__more-menu" role="menu">
                        <button type="button" role="menuitem" className="nexis-detail-email-panel__more-item" onClick={() => runMenuAction(handleReply)}>
                          Reply
                        </button>
                        <button type="button" role="menuitem" className="nexis-detail-email-panel__more-item" onClick={() => runMenuAction(handleForward)}>
                          Forward
                        </button>
                        <button type="button" role="menuitem" className="nexis-detail-email-panel__more-item" onClick={() => runMenuAction(handleDownload)}>
                          Download message
                        </button>
                        <button type="button" role="menuitem" className="nexis-detail-email-panel__more-item" onClick={() => runMenuAction(handlePrint)}>
                          Print
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="nexis-detail-email-panel__more-item nexis-detail-email-panel__more-item--danger"
                          onClick={() => runMenuAction(handleDelete)}
                        >
                          Delete
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="nexis-detail-email-panel__mail-body">
              <p className="nexis-detail-email-panel__mail-content">{body}</p>
            </div>

            <div className="nexis-detail-email-panel__mail-footer">
              <button type="button" className="nexis-detail-email-panel__footer-btn" onClick={handleReply}>
                <IconReply />
                <span>Reply</span>
              </button>
              <button type="button" className="nexis-detail-email-panel__footer-btn" onClick={handleForward}>
                <IconForward />
                <span>Forward</span>
              </button>
            </div>
          </article>
        </section>

        <NexisLeadDetailRail
          lead={lead}
          replyToMessage={message}
          gmailContext={gmailContext}
          showReply
          showLatestNotes={false}
        />
      </div>
    </div>
  );
}
