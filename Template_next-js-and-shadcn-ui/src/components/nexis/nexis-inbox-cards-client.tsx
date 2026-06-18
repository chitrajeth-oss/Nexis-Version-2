"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { NexisEmailDeleteButton } from "@/components/nexis/nexis-email-delete-button";
import { useInboxReadKeys, useInboxThreadDisplayUnread } from "@/components/nexis/nexis-inbox-unread-ui";
import type { InboxChannelFilter } from "@/components/nexis/nexis-inbox-cards";
import type { Lead } from "@/data/leads";
import { pendingResponseMessageIds } from "@/lib/nexis/dashboard-kpi";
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

function InboxThreadCard({
  thread,
  lead,
  pendingIds,
  onDelete,
}: {
  thread: InboxThreadRow;
  lead?: Lead;
  pendingIds: Set<string>;
  onDelete: (threadId: string) => void;
}) {
  const readKeys = useInboxReadKeys();
  const unread = useInboxThreadDisplayUnread(thread, readKeys, lead, pendingIds);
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
          <div className="nexis-contacts__email-top-actions">
            <time className="nexis-queue-card-ts" dateTime={thread.occurredAt.toISOString()}>
              {formatGmailStyleTimestamp(thread.occurredAt)}
            </time>
            <NexisEmailDeleteButton
              label={`Delete thread from ${thread.leadName}`}
              onDelete={() => onDelete(thread.id)}
            />
          </div>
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
  leads = [],
  embedded = false,
}: {
  threads: InboxThreadRow[];
  leads?: Lead[];
  channel: InboxChannelFilter;
  inboxChip: "all" | "waiting" | "hot" | "followup";
  embedded?: boolean;
}) {
  const leadsById = new Map(leads.map((lead) => [lead.id, lead]));
  const pendingIds = pendingResponseMessageIds(
    threads.filter((thread) => thread.channel === "email"),
    leads,
  );
  const [hiddenThreadIds, setHiddenThreadIds] = useState<Set<string>>(() => new Set());

  const hideThread = useCallback((threadId: string) => {
    setHiddenThreadIds((prev) => {
      const next = new Set(prev);
      next.add(threadId);
      return next;
    });
  }, []);

  const visibleThreads = useMemo(
    () => threads.filter((thread) => !hiddenThreadIds.has(thread.id)),
    [hiddenThreadIds, threads],
  );

  const list = (
    <>
      <div className="nexis-today-queue-list nexis-inbox-thread-list">
        {visibleThreads.map((thread) => (
          <InboxThreadCard
            key={`${thread.leadId}:${thread.messageId}`}
            thread={thread}
            lead={leadsById.get(thread.leadId)}
            pendingIds={pendingIds}
            onDelete={hideThread}
          />
        ))}
      </div>

      {!visibleThreads.length ? (
        <p className="muted nexis-inbox-thread-empty">No threads for this channel.</p>
      ) : null}
    </>
  );

  if (embedded) {
    return list;
  }

  return <div className="profile-stack nexis-inbox-cards-stack">{list}</div>;
}
