"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { NexisCopy } from "@/components/nexis/nexis-copy";
import { NexisLeadReplyComposer } from "@/components/nexis/nexis-lead-reply-composer";
import type { Lead, Message } from "@/data/leads";
import { useAgentNotes } from "@/lib/nexis/use-agent-notes";
import { contactInitials, sourceLabel, statusBadgeLabel } from "@/lib/nexis/contacts-view";
import type { LeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { buildSuggestedEmailReply, suggestedReplySubject } from "@/lib/nexis/suggested-email-reply";

function IconBack() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M6 3h4l2 6-3 2a12 12 0 006 6l2-3 6 2v4a2 2 0 01-2 2C9 20 4 15 4 8a2 2 0 012-2z" strokeLinejoin="round" />
    </svg>
  );
}

function IconMail() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="1" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

function IconCalendar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M4 11h16" strokeLinecap="round" />
    </svg>
  );
}

function IconMore() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function formatLastActivity(d: Date): string {
  return d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

export function NexisLeadDetailRail({
  lead,
  gmailContext = null,
  replyToMessage = null,
  showReply = false,
  composerVariant = "reply",
  showLatestNotes = true,
}: {
  lead: Lead;
  gmailContext?: LeadGmailContext | null;
  replyToMessage?: Message | null;
  showReply?: boolean;
  composerVariant?: "reply" | "new";
  showLatestNotes?: boolean;
}) {
  const router = useRouter();
  const contactsHref = `/contacts?id=${encodeURIComponent(lead.id)}`;
  const badge = statusBadgeLabel(lead.status);
  const suggestedEmail = useMemo(
    () => buildSuggestedEmailReply(lead, replyToMessage),
    [lead, replyToMessage],
  );
  const replySubject = useMemo(
    () => suggestedReplySubject(replyToMessage, gmailContext?.subject),
    [replyToMessage, gmailContext?.subject],
  );

  const { notes: agentNotes, saveNote } = useAgentNotes(lead.id, lead.notes);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteStatus, setNoteStatus] = useState<string | null>(null);

  const stampFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    [],
  );

  const latestNote = agentNotes[0] ?? null;

  const saveAgentNote = useCallback(() => {
    saveNote(noteDraft);
    setNoteDraft("");
    setNoteStatus("Note saved on this device.");
  }, [noteDraft, saveNote]);

  const goBack = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <div
      className={`nexis-detail-email-rail${showReply ? " nexis-detail-email-rail--with-reply" : ""}`}
      aria-label="Contact and notes"
    >
      <section
        className={`nexis-contacts__profile card nexis-detail-email-panel__contact-card${showReply ? " nexis-detail-email-panel__contact-card--reply-view" : ""}`}
      >
        {!showReply ? (
          <div className="nexis-contacts__breadcrumb muted">
            <Link href="/contacts" className="link-teal">
              Lead
            </Link>
            <span className="nexis-contacts__bc-sep" aria-hidden>
              /
            </span>
            <Link href={contactsHref}>{lead.name}</Link>
          </div>
        ) : null}

        <div className="nexis-contacts__hero">
          <div className="nexis-contacts__avatar-wrap">
            <span className="nexis-contacts__avatar nexis-contacts__avatar--initials" aria-hidden>
              {contactInitials(lead.name)}
            </span>
          </div>
          <div className="nexis-contacts__hero-text">
            <div className="nexis-contacts__name-row">
              <h1 className="nexis-contacts__name">{lead.name}</h1>
              <button
                type="button"
                className="nexis-contacts__back-btn"
                onClick={goBack}
                aria-label="Go back"
                title="Back"
              >
                <IconBack />
              </button>
            </div>
            {lead.company && !showReply ? <p className="nexis-contacts__company muted">{lead.company}</p> : null}
            {showReply ? (
              <p className="nexis-contacts__hero-email">{lead.email}</p>
            ) : (
              <span className="nexis-contacts__badge">
                <span className="nexis-contacts__badge-dot" aria-hidden />
                {badge}
              </span>
            )}
          </div>
        </div>

        {showReply ? (
          <div className="nexis-contacts__actions" role="toolbar" aria-label="Contact actions">
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Call" disabled={!lead.phone}>
              <IconPhone />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Message">
              <IconMail />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Email">
              <IconMail />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Schedule">
              <IconCalendar />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="More">
              <IconMore />
            </button>
          </div>
        ) : (
          <>
            <div className="nexis-contacts__actions" role="toolbar" aria-label="Contact actions">
              <button type="button" className="nexis-contacts__icon-btn" aria-label="Call" disabled={!lead.phone}>
                <IconPhone />
              </button>
              <button type="button" className="nexis-contacts__icon-btn" aria-label="Message">
                <IconMail />
              </button>
              <button type="button" className="nexis-contacts__icon-btn" aria-label="Email">
                <IconMail />
              </button>
              <button type="button" className="nexis-contacts__icon-btn" aria-label="Schedule">
                <IconCalendar />
              </button>
              <button type="button" className="nexis-contacts__icon-btn" aria-label="More">
                <IconMore />
              </button>
            </div>

            <div className="nexis-contacts__section">
              <h2 className="nexis-contacts__section-title">Contact info</h2>
              <div className="nexis-contacts__field">
                <span className="nexis-contacts__label muted">Email</span>
                <div className="nexis-contacts__field-row">
                  <span>{lead.email}</span>
                  <NexisCopy text={lead.email} label="Copy" />
                </div>
              </div>
              <Link href="/property-interest" className="link-teal nexis-contacts__add-link">
                + Add a property
              </Link>
            </div>

            <div className="nexis-contacts__section nexis-contacts__section--meta">
              <div className="nexis-contacts__meta-stack">
                <div>
                  <div className="nexis-contacts__label muted">Last activity</div>
                  <div className="nexis-contacts__meta-val">{formatLastActivity(lead.lastMessageTime)}</div>
                </div>
                <div>
                  <div className="nexis-contacts__label muted">Lead source</div>
                  <div className="nexis-contacts__meta-val nexis-contacts__meta-val--with-icon">
                    <span className="nexis-contacts__g-mark" aria-hidden>
                      G
                    </span>
                    {sourceLabel(lead.source)}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {showReply ? (
        <section id="nexis-reply-draft" className="card nexis-detail-email-panel__rail-section nexis-detail-email-panel__reply">
          <NexisLeadReplyComposer
            lead={lead}
            gmailContext={gmailContext}
            replyToMessage={replyToMessage}
            suggestedBody={suggestedEmail}
            replySubject={replySubject}
            variant={composerVariant}
            hideGmailLink
            embedded
          />
        </section>
      ) : null}

      {showLatestNotes ? (
        <section className="card nexis-detail-email-panel__rail-section nexis-detail-email-panel__latest-notes">
          <h2 className="nexis-detail-email-panel__section-title">Latest Notes</h2>
          {latestNote ? (
            <div className="nexis-detail-email-panel__latest-item">
              <div className="muted nexis-detail-email-panel__latest-meta">
                {stampFormatter.format(new Date(latestNote.createdAt))}
              </div>
              <p>{latestNote.content}</p>
            </div>
          ) : (
            <p className="muted nexis-detail-email-panel__latest-empty">No notes yet.</p>
          )}
        </section>
      ) : null}

      {!showReply ? (
        <section className="card nexis-detail-email-panel__rail-section nexis-detail-email-panel__notes">
          <div className="nexis-detail-email-panel__card-head">
            <h2 className="nexis-detail-email-panel__card-title">Add Notes</h2>
          </div>
          <textarea
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            rows={4}
            className="nexis-detail-email-panel__textarea"
            placeholder="Private notes (not saved)"
            aria-label="Add agent note"
          />
          <div className="nexis-detail-email-panel__notes-actions">
            <button type="button" className="nexis-lead-ws__primary-btn" disabled={!noteDraft.trim()} onClick={saveAgentNote}>
              Save note
            </button>
          </div>
          {noteStatus ? <p className="muted nexis-detail-email-panel__note-status">{noteStatus}</p> : null}
        </section>
      ) : null}
    </div>
  );
}
