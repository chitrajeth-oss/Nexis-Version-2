"use client";

import Link from "next/link";

import { useInboxReadKeys, useInboxThreadDisplayUnread } from "@/components/nexis/nexis-inbox-unread-ui";
import type { InboxChannelFilter } from "@/components/nexis/nexis-inbox-cards";
import { formatGmailStyleTimestamp, type InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";
import { leadDetailPath, leadEmailDetailPath } from "@/lib/nexis/lead-routes";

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

function InboxThreadCard({ thread }: { thread: InboxThreadRow }) {
  const readKeys = useInboxReadKeys();
  const unread = useInboxThreadDisplayUnread(thread, readKeys);
  const readClass = unread ? "nexis-inbox-thread-card--unread" : "nexis-inbox-thread-card--read";

  return (
    <Link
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
}

export function NexisInboxCardsClient({
  threads,
  embedded = false,
}: {
  threads: InboxThreadRow[];
  channel: InboxChannelFilter;
  inboxChip: "all" | "waiting" | "hot" | "followup";
  embedded?: boolean;
}) {
  const list = (
    <>
      <div className="nexis-today-queue-list nexis-inbox-thread-list">
        {threads.map((thread) => (
          <InboxThreadCard key={thread.id} thread={thread} />
        ))}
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
