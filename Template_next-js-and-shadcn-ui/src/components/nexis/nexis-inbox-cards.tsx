import Link from "next/link";

import type { Lead } from "@/data/leads";
import { formatGmailStyleTimestamp, type InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";
import { leadDetailPath, leadEmailDetailPath } from "@/lib/nexis/lead-routes";

export type InboxChannelFilter = "all" | "email" | "text";
export type InboxChipFilter = "all" | "waiting" | "hot" | "followup";

function oneLineSnippet(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) {
    return flat;
  }
  return `${flat.slice(0, max)}…`;
}

function inboxThreadHref(thread: InboxThreadRow): string {
  if (thread.channel === "text") {
    return leadDetailPath(thread.leadId, "text");
  }
  return leadEmailDetailPath(thread.leadId, thread.messageId);
}

export type NexisInboxCardsProps = {
  threads: InboxThreadRow[];
  channel: InboxChannelFilter;
  inboxChip: InboxChipFilter;
  plainSurface?: boolean;
  embedded?: boolean;
};

export function NexisInboxCards({ threads, embedded = false }: NexisInboxCardsProps) {
  const list = (
    <>
      <div className="nexis-today-queue-list nexis-inbox-thread-list">
        {threads.map((thread) => {
          const unread = thread.emailUnread;
          const readClass = unread ? "nexis-inbox-thread-card--unread" : "nexis-inbox-thread-card--read";

          return (
            <Link
              key={thread.id}
              href={inboxThreadHref(thread)}
              className={`nexis-queue-card nexis-inbox-thread-card ${readClass}`}
            >
              <div className="nexis-queue-card-body">
                <div className="nexis-queue-card-row nexis-queue-card-row--head">
                  <span className="nexis-queue-card-name">
                    {thread.leadName}
                    {unread ? (
                      <span className="nexis-inbox-new-marker" title="New message" aria-label="New message">
                        *
                      </span>
                    ) : null}
                  </span>
                  <time className="nexis-queue-card-ts" dateTime={thread.occurredAt.toISOString()}>
                    {formatGmailStyleTimestamp(thread.occurredAt)}
                  </time>
                </div>
                <div className="nexis-queue-card-row nexis-queue-card-row--subject muted">
                  <span className="nexis-inbox-thread-subject">{thread.subject}</span>
                </div>
                <div className="nexis-queue-card-row nexis-queue-card-row--body">
                  <p className="nexis-queue-card-snippet">{oneLineSnippet(thread.snippet)}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {!threads.length ? (
        <p className="muted nexis-inbox-thread-empty">No threads for this channel.</p>
      ) : null}
    </>
  );

  if (embedded) {
    return list;
  }

  return <div className="profile-stack nexis-inbox-cards-stack">{list}</div>;
}

export function filterLeadsByInboxChip(leads: Lead[], chip: InboxChipFilter): Lead[] {
  switch (chip) {
    case "waiting":
      return leads.filter((l) => l.status === "waiting" || l.status === "new");
    case "hot":
      return leads.filter((l) => l.urgency === "high");
    case "followup":
      return leads.filter((l) => Boolean(l.reminderDue || l.nextAction));
    default:
      return leads;
  }
}

export function parseInboxChip(raw: string | undefined): InboxChipFilter {
  if (raw === "waiting" || raw === "hot" || raw === "followup") {
    return raw;
  }
  return "all";
}
