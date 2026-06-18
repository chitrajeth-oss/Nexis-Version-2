"use client";

import { useEffect, useState } from "react";

import type { Lead } from "@/data/leads";
import { countNewMessages, isUnreadNewMessageThread, pendingResponseMessageIds } from "@/lib/nexis/dashboard-kpi";
import {
  INBOX_THREAD_READ_EVENT,
  readInboxThreadKeysFromSession,
  type InboxThreadReadDetail,
} from "@/lib/nexis/inbox-read-state";
import type { InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

export function useInboxReadKeys(): Set<string> {
  const [readKeys, setReadKeys] = useState<Set<string>>(() => readInboxThreadKeysFromSession());

  useEffect(() => {
    const sync = () => setReadKeys(readInboxThreadKeysFromSession());
    const onThreadRead = (event: Event) => {
      const detail = (event as CustomEvent<InboxThreadReadDetail>).detail;
      if (!detail?.leadId || !detail?.messageId) {
        sync();
        return;
      }
      setReadKeys((prev) => {
        const next = new Set(prev);
        next.add(`${detail.leadId}:${detail.messageId}`);
        return next;
      });
    };

    window.addEventListener(INBOX_THREAD_READ_EVENT, onThreadRead);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener(INBOX_THREAD_READ_EVENT, onThreadRead);
      window.removeEventListener("focus", sync);
    };
  }, []);

  return readKeys;
}

export function NexisInboxUnreadFlag({ inboxThreads }: { inboxThreads: InboxThreadRow[] }) {
  const readKeys = useInboxReadKeys();
  const unreadCount = countNewMessages(inboxThreads, [], readKeys);

  return (
    <span
      className="nexis-inbox-new-flag"
      title={`${unreadCount} new or unread message${unreadCount === 1 ? "" : "s"}`}
      aria-label={`${unreadCount} new or unread messages`}
    >
      {unreadCount > 0 ? (
        <>
          <span className="nexis-inbox-new-marker nexis-inbox-new-marker--flag" aria-hidden>
            *
          </span>
          {unreadCount}
        </>
      ) : (
        unreadCount
      )}
    </span>
  );
}

export function NexisInboxNewMessagesKpi({
  inboxThreads,
  leads,
  emailThreadCount,
  smsThreadCount,
}: {
  inboxThreads: InboxThreadRow[];
  leads: Lead[];
  emailThreadCount: number;
  smsThreadCount: number;
}) {
  const readKeys = useInboxReadKeys();
  const unreadCount = countNewMessages(inboxThreads, leads, readKeys);

  return (
    <div
      className={`nexis-kpi-card nexis-hub-stat-card${unreadCount > 0 ? " nexis-hub-stat-card--has-new" : ""}`}
    >
      <div className="nexis-hub-stat-title">
        New Messages
        {unreadCount > 0 ? (
          <span className="nexis-inbox-new-marker" title="New messages waiting" aria-hidden>
            *
          </span>
        ) : null}
      </div>
      <div className="nexis-hub-stat-sub muted">Unified Email + SMS capture</div>
      <div className="nexis-hub-stat-value">{unreadCount}</div>
      <div className="nexis-hub-stat-footer">
        <span className="nexis-pill nexis-pill-ref-neutral">Email {emailThreadCount}</span>
        <span className="nexis-pill nexis-pill-ref-neutral">SMS {smsThreadCount}</span>
      </div>
    </div>
  );
}

export function useInboxThreadDisplayUnread(
  thread: InboxThreadRow,
  readKeys: Set<string>,
  lead?: Lead,
  pendingIds?: Set<string>,
): boolean {
  return isUnreadNewMessageThread(thread, lead, readKeys, pendingIds);
}
