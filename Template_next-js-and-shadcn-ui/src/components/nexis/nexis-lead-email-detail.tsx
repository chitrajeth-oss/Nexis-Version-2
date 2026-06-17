"use client";

import { useMemo } from "react";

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

export function NexisLeadEmailDetail({
  lead,
  message,
  gmailContext = null,
}: {
  lead: Lead;
  message: Message;
  gmailContext?: LeadGmailContext | null;
}) {
  const { subject, body } = parseEmailContent(message);
  const isLead = message.from === "lead";
  const senderName = isLead ? lead.name : "You";
  const senderEmail = isLead ? lead.email : gmailContext?.googleEmail ?? "me";

  const timestamp = useMemo(() => formatGmailDetailTimestamp(message.timestamp), [message.timestamp]);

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
              <time className="nexis-detail-email-panel__mail-date" dateTime={new Date(message.timestamp).toISOString()}>
                {timestamp.label}
                {timestamp.relative ? <span className="nexis-detail-email-panel__mail-date-relative"> ({timestamp.relative})</span> : null}
              </time>
            </div>

            <div className="nexis-detail-email-panel__mail-body">
              <p className="nexis-detail-email-panel__mail-content">{body}</p>
            </div>
          </article>
        </section>

        <NexisLeadDetailRail lead={lead} gmailContext={gmailContext} showReply showLatestNotes={false} />
      </div>
    </div>
  );
}
