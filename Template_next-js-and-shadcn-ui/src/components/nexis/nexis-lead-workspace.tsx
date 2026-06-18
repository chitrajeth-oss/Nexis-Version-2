"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { NexisChatThread } from "@/components/nexis/nexis-chat-thread";
import { NexisComposePopup } from "@/components/nexis/nexis-compose-popup";
import { NexisEmailDeleteButton } from "@/components/nexis/nexis-email-delete-button";
import { NexisLeadDetailRail } from "@/components/nexis/nexis-lead-detail-rail";
import { NexisPanelBackButton } from "@/components/nexis/nexis-panel-back-button";
import type { Lead, Message } from "@/data/leads";
import { channelLabel, mockLeads } from "@/data/leads";
import { useAgentNotes } from "@/lib/nexis/use-agent-notes";
import { emailRowsForLead, formatInboxLeadHeading } from "@/lib/nexis/contacts-view";
import { chatMessagesForLead, normalizeLeadDates, withChannelDemoMessages } from "@/lib/nexis/channel-demo-messages";
import type { LeadGmailContext } from "@/lib/nexis/lead-gmail-context";
import { isContactsContext, leadEmailDetailPath } from "@/lib/nexis/lead-routes";
import { oneLineSnippet } from "@/lib/nexis/inbox-thread-rows";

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

function IconCompose() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" strokeLinecap="round" strokeLinejoin="round" />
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
  const textChatMessages = useMemo(() => chatMessagesForLead(displayLead, "text"), [displayLead]);
  const whatsappChatMessages = useMemo(() => chatMessagesForLead(displayLead, "whatsapp"), [displayLead]);
  const { notes: agentNotes } = useAgentNotes(lead.id, lead.notes);
  const [hiddenRowIds, setHiddenRowIds] = useState<Set<string>>(() => new Set());
  const [composeOpen, setComposeOpen] = useState(false);

  const visibleEmailRows = useMemo(
    () => emailRows.filter((row) => !hiddenRowIds.has(row.id)),
    [emailRows, hiddenRowIds],
  );

  const hideRow = useCallback((rowId: string) => {
    setHiddenRowIds((prev) => {
      const next = new Set(prev);
      next.add(rowId);
      return next;
    });
  }, []);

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

  const handleCompose = useCallback(() => {
    setComposeOpen(true);
  }, []);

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
      <h2 className="nexis-contacts__emails-h">Emails ({visibleEmailRows.length})</h2>
      {visibleEmailRows.length === 0 ? (
        <p className="muted">No Gmail messages synced for this contact yet.</p>
      ) : (
        <ul className="nexis-contacts__email-list">
          {visibleEmailRows.map((row) => (
            <li key={row.id} className="nexis-contacts__email-item nexis-detail-email-thread-item nexis-detail-email-thread-item--no-reply">
              <div className="nexis-contacts__email-avatar" aria-hidden>
                {row.initials}
              </div>
              <Link
                href={leadEmailDetailPath(lead.id, row.id, emailFrom)}
                className="nexis-detail-email-thread-item__main nexis-detail-email-thread-item__main--full nexis-detail-email-thread-item__main--content-only"
              >
                <div className="nexis-contacts__email-main">
                  <div className="nexis-contacts__email-top">
                    <div className="nexis-contacts__email-top-main">
                      <span className="nexis-contacts__email-from">{row.sender}</span>
                      <span className="nexis-contacts__email-to muted">{row.toLine}</span>
                    </div>
                    <div className="nexis-contacts__email-top-actions">
                      <span className="nexis-contacts__email-time muted">{row.occurredAt}</span>
                      <NexisEmailDeleteButton
                        label={`Delete email from ${row.sender}`}
                        onDelete={() => hideRow(row.id)}
                      />
                    </div>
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

  const renderChatThread = (variant: "text" | "whatsapp", items: Message[]) => (
    <NexisChatThread lead={displayLead} messages={items.filter((msg) => !hiddenRowIds.has(msg.id))} variant={variant} />
  );

  const renderMessageTimeline = (items: Message[]) => {
    const visibleItems = items.filter((msg) => !hiddenRowIds.has(msg.id));

    if (!visibleItems.length) {
      return <p className="muted nexis-detail-email-panel__empty">No messages for this channel yet.</p>;
    }
    return (
      <ul className="nexis-detail-email-panel__timeline">
        {visibleItems.map((msg) => {
          const senderName = msg.from === "lead" ? lead.name : "You";
          const body = activityBodyText(msg.content);
          const isEmptyBody = body === "(no body)";
          const preview = isEmptyBody ? body : oneLineSnippet(body);

          return (
            <li key={msg.id} className="nexis-detail-email-panel__timeline-item">
              <article className="nexis-detail-email-panel__timeline-card">
                <div className="nexis-detail-email-panel__timeline-main">
                  <div className="nexis-detail-email-panel__timeline-title-row">
                    <div className="nexis-detail-email-panel__timeline-title">
                      <span className="nexis-detail-email-panel__timeline-channel">{channelLabel(msg.channel)}</span>
                      <span className="nexis-detail-email-panel__timeline-sender">{senderName}</span>
                    </div>
                    <div className="nexis-contacts__email-top-actions">
                      <time className="nexis-detail-email-panel__timeline-ts" dateTime={msg.timestamp.toISOString()}>
                        {stampFormatter.format(msg.timestamp)}
                      </time>
                      <NexisEmailDeleteButton
                        label={`Delete message from ${senderName}`}
                        onDelete={() => hideRow(msg.id)}
                      />
                    </div>
                  </div>
                  <p
                    className={`nexis-detail-email-panel__timeline-body${isEmptyBody ? " nexis-detail-email-panel__timeline-body--empty" : ""}`}
                  >
                    {preview}
                  </p>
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
      case "all": {
        const visibleCount = messages.filter((msg) => !hiddenRowIds.has(msg.id)).length;
        return (
          <>
            <h2 className="nexis-detail-email-panel__panel-title">All activity ({visibleCount})</h2>
            {renderMessageTimeline(messages)}
          </>
        );
      }
      case "text":
        return renderChatThread("text", textChatMessages);
      case "whatsapp":
        return renderChatThread("whatsapp", whatsappChatMessages);
      default:
        return null;
    }
  };

  const isChatTab = tab === "text" || tab === "whatsapp";

  return (
    <div className="nexis-detail-email-page nexis-main-tint">
      <header className="nexis-page-head nexis-detail-email-page__head">
        <div className="nexis-detail-email-page__head-row">
          <div>
            <h2>{formatInboxLeadHeading(displayLead.name)}</h2>
          </div>
        </div>
      </header>

      <div className="nexis-detail-email-layout nexis-detail-email-layout--inbox nexis-detail-email-layout--inbox-focus">
        <section
          className="nexis-contacts__panel card nexis-detail-email-panel__main-panel nexis-detail-email-panel__main-panel--inbox"
          aria-label="Thread content"
        >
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
              <button
                type="button"
                className="nexis-detail-email-panel__compose-btn"
                aria-label="Compose email"
                title="Compose a new email to this contact"
                onClick={handleCompose}
              >
                <IconCompose />
                <span>Compose</span>
              </button>
            </div>
            <NexisPanelBackButton />
          </div>

          <div
            className={`nexis-contacts__tab-body nexis-detail-email-panel__tab-body${isChatTab ? " nexis-detail-email-panel__tab-body--chat" : " nexis-detail-email-panel__tab-body--scroll"}`}
          >
            {renderMainPanel()}
          </div>
        </section>

        <NexisLeadDetailRail lead={lead} gmailContext={gmailContext} />
      </div>

      <NexisComposePopup lead={lead} open={composeOpen} onClose={() => setComposeOpen(false)} />
    </div>
  );
}
