"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { NexisLeadDetailRail } from "@/components/nexis/nexis-lead-detail-rail";
import { NexisPanelBackButton } from "@/components/nexis/nexis-panel-back-button";
import type { Lead, Message } from "@/data/leads";
import { channelLabel, mockLeads } from "@/data/leads";
import { useAgentNotes } from "@/lib/nexis/use-agent-notes";
import { emailRowsForLead, formatInboxLeadHeading } from "@/lib/nexis/contacts-view";
import { channelRowsForLead, channelThreadHeading, normalizeLeadDates, withChannelDemoMessages } from "@/lib/nexis/channel-demo-messages";
import type { LeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { isContactsContext, leadEmailDetailPath } from "@/lib/nexis/lead-routes";

export type DetailEmailTab = "all" | "email" | "text" | "whatsapp" | "agent-notes" | "documents";

const DETAIL_TABS: { id: DetailEmailTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "email", label: "Email" },
  { id: "text", label: "Text" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "agent-notes", label: "Notes" },
  { id: "documents", label: "Documents" },
];

function parseDetailTab(raw: string | null): DetailEmailTab {
  if (
    raw === "email" ||
    raw === "text" ||
    raw === "whatsapp" ||
    raw === "agent-notes" ||
    raw === "documents" ||
    raw === "all"
  ) {
    return raw;
  }
  return "all";
}

function setTabSearchParam(params: URLSearchParams, next: DetailEmailTab): void {
  if (next === "all") {
    params.delete("tab");
  } else {
    params.set("tab", next);
  }
}

function sortedMessages(messages: Message[]): Message[] {
  return [...messages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

function ActivityChannelIcon({ channel }: { channel: Message["channel"] }) {
  if (channel === "email") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="1" />
        <path d="M3 7l9 6 9-6" />
      </svg>
    );
  }

  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M21 15a4 4 0 01-4 4H8l-5 3V7a4 4 0 014-4h10a4 4 0 014 4z" strokeLinejoin="round" />
    </svg>
  );
}

function activityBodyText(content: string): string {
  const trimmed = content.trim();
  return trimmed || "(no body)";
}

export function NexisLeadWorkspace({
  lead,
  rosterLeads = mockLeads,
  gmailContext = null,
}: {
  lead: Lead;
  rosterLeads?: Lead[];
  gmailContext?: LeadGmailContext | null;
}) {
  void rosterLeads;
  void gmailContext;

  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = parseDetailTab(searchParams.get("tab"));
  const fromContacts = isContactsContext(searchParams.get("from"));
  const emailFrom: "contacts" | undefined = fromContacts ? "contacts" : undefined;

  const displayLead = useMemo(() => normalizeLeadDates(lead), [lead]);
  const messages = useMemo(() => sortedMessages(withChannelDemoMessages(displayLead)), [displayLead]);
  const emailRows = useMemo(() => emailRowsForLead(displayLead), [displayLead]);
  const textRows = useMemo(() => channelRowsForLead(displayLead, "text"), [displayLead]);
  const { notes: agentNotes } = useAgentNotes(lead.id, lead.notes);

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

  const setTab = useCallback(
    (next: DetailEmailTab) => {
      const params = new URLSearchParams(searchParams.toString());
      setTabSearchParam(params, next);
      const q = params.toString();
      router.replace(q ? `/leads/${lead.id}?${q}` : `/leads/${lead.id}`, { scroll: false });
    },
    [lead.id, router, searchParams],
  );

  const renderEmailThreadList = () => (
    <>
      <h2 className="nexis-contacts__emails-h">Emails ({emailRows.length})</h2>
      {emailRows.length === 0 ? (
        <p className="muted">No Gmail messages synced for this contact yet.</p>
      ) : (
        <ul className="nexis-contacts__email-list">
          {emailRows.map((row) => (
            <li key={row.id} className="nexis-contacts__email-item nexis-detail-email-thread-item nexis-detail-email-thread-item--no-reply">
              <Link
                href={leadEmailDetailPath(lead.id, row.id, emailFrom)}
                className="nexis-detail-email-thread-item__main nexis-detail-email-thread-item__main--full"
              >
                <div className="nexis-contacts__email-avatar" aria-hidden>
                  {row.initials}
                </div>
                <div className="nexis-contacts__email-main">
                  <div className="nexis-contacts__email-top">
                    <div className="nexis-contacts__email-top-main">
                      <span className="nexis-contacts__email-from">{row.sender}</span>
                      <span className="nexis-contacts__email-to muted">{row.toLine}</span>
                    </div>
                    <span className="nexis-contacts__email-time muted">{row.occurredAt}</span>
                  </div>
                  <div className="nexis-contacts__email-subject">{row.subject}</div>
                  <div className="nexis-contacts__email-preview muted">{row.preview}</div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const renderChannelThreadList = (heading: string, rows: ReturnType<typeof channelRowsForLead>, demoNote: string) => (
    <>
      <h2 className="nexis-contacts__emails-h">
        {heading} ({rows.length})
      </h2>
      <p className="muted nexis-detail-email-panel__demo-note">{demoNote}</p>
      <ul className="nexis-contacts__email-list">
        {rows.map((row) => (
          <li key={row.id} className="nexis-contacts__email-item nexis-detail-email-thread-item nexis-detail-email-thread-item--no-reply">
            <div className="nexis-detail-email-thread-item__main nexis-detail-email-thread-item__main--static nexis-detail-email-thread-item__main--full">
              <div className="nexis-contacts__email-avatar" aria-hidden>
                {row.initials}
              </div>
              <div className="nexis-contacts__email-main">
                <div className="nexis-contacts__email-top">
                  <div className="nexis-contacts__email-top-main">
                    <span className="nexis-contacts__email-from">{row.sender}</span>
                    <span className="nexis-contacts__email-to muted">{row.toLine}</span>
                  </div>
                  <span className="nexis-contacts__email-time muted">{row.occurredAt}</span>
                </div>
                <div className="nexis-contacts__email-preview muted">{row.preview}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );

  const renderTextThreadList = () =>
    renderChannelThreadList(
      channelThreadHeading(),
      textRows,
      "V1 demo thread — sample SMS for layout preview.",
    );

  const renderWhatsAppThreadList = () =>
    renderChannelThreadList(
      "WhatsApp messages",
      textRows,
      "V1 demo thread — sample WhatsApp for layout preview.",
    );

  const renderMessageTimeline = (items: Message[]) => {
    if (!items.length) {
      return <p className="muted nexis-detail-email-panel__empty">No messages for this channel yet.</p>;
    }
    return (
      <ul className="nexis-detail-email-panel__timeline">
        {items.map((msg) => {
          const senderName = msg.from === "lead" ? lead.name : "You";
          const body = activityBodyText(msg.content);
          const isEmptyBody = body === "(no body)";

          return (
            <li key={msg.id} className="nexis-detail-email-panel__timeline-item">
              <article className="nexis-detail-email-panel__timeline-card">
                <div className="nexis-detail-email-panel__timeline-top">
                  <span
                    className={`nexis-detail-email-panel__timeline-icon nexis-detail-email-panel__timeline-icon--${msg.channel}`}
                    aria-hidden
                  >
                    <ActivityChannelIcon channel={msg.channel} />
                  </span>
                  <div className="nexis-detail-email-panel__timeline-main">
                    <div className="nexis-detail-email-panel__timeline-title-row">
                      <div className="nexis-detail-email-panel__timeline-title">
                        <span className="nexis-detail-email-panel__timeline-channel">{channelLabel(msg.channel)}</span>
                        <span className="nexis-detail-email-panel__timeline-sender">{senderName}</span>
                      </div>
                      <time className="nexis-detail-email-panel__timeline-ts" dateTime={msg.timestamp.toISOString()}>
                        {stampFormatter.format(msg.timestamp)}
                      </time>
                    </div>
                    <p
                      className={`nexis-detail-email-panel__timeline-body${isEmptyBody ? " nexis-detail-email-panel__timeline-body--empty" : ""}`}
                    >
                      {body}
                    </p>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    );
  };

  const renderAgentNotesList = () => {
    if (!agentNotes.length) {
      return <p className="muted">No notes yet.</p>;
    }
    return (
      <ul className="nexis-detail-email-panel__notes-list">
        {agentNotes.map((note) => (
          <li key={note.id} className="nexis-detail-email-panel__notes-item">
            <div className="nexis-detail-email-panel__notes-meta muted">
              Agent · {stampFormatter.format(new Date(note.createdAt))}
            </div>
            <p className="nexis-detail-email-panel__notes-body">{note.content}</p>
          </li>
        ))}
      </ul>
    );
  };

  const renderMainPanel = () => {
    switch (tab) {
      case "email":
        return renderEmailThreadList();
      case "agent-notes":
        return (
          <>
            <h2 className="nexis-detail-email-panel__panel-title">Notes</h2>
            <p className="muted nexis-detail-email-panel__panel-sub">Notes written by you for this contact.</p>
            {renderAgentNotesList()}
          </>
        );
      case "documents":
        return (
          <>
            <h2 className="nexis-detail-email-panel__panel-title">Documents</h2>
            <p className="muted">No documents attached for this contact (V1 placeholder).</p>
          </>
        );
      case "all":
        return (
          <>
            <h2 className="nexis-detail-email-panel__panel-title">All activity</h2>
            <p className="muted nexis-detail-email-panel__panel-sub">
              {messages.length} message{messages.length === 1 ? "" : "s"} across email and SMS.
            </p>
            {renderMessageTimeline(messages)}
          </>
        );
      case "text":
        return renderTextThreadList();
      case "whatsapp":
        return renderWhatsAppThreadList();
      default:
        return null;
    }
  };

  return (
    <div className="nexis-detail-email-page nexis-main-tint">
      <header className="nexis-page-head nexis-detail-email-page__head">
        <div className="nexis-detail-email-page__head-row">
          <div>
            <h2>{formatInboxLeadHeading(displayLead.name)}</h2>
            <p className="muted">Unified threads across Gmail, SMS, and WhatsApp (V1 mock data).</p>
          </div>
        </div>
      </header>

      <div className="nexis-detail-email-layout nexis-detail-email-layout--inbox">
        <section className="nexis-contacts__panel card nexis-detail-email-panel__main-panel" aria-label="Thread content">
          <div className="nexis-detail-email-panel__tabs-bar">
            <div className="nexis-contacts__tabs nexis-detail-email-panel__tabs" role="tablist" aria-label="Contact thread filters">
              {DETAIL_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`nexis-contacts__tab${tab === t.id ? " nexis-contacts__tab--active" : ""}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <NexisPanelBackButton />
          </div>

          <div className="nexis-contacts__tab-body nexis-detail-email-panel__tab-body">{renderMainPanel()}</div>
        </section>

        <NexisLeadDetailRail lead={lead} gmailContext={gmailContext} />
      </div>
    </div>
  );
}
