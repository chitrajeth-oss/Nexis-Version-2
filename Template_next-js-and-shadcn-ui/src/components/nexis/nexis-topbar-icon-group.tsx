"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { useInboxReadKeys } from "@/components/nexis/nexis-inbox-unread-ui";
import { NexisFaqContent } from "@/components/nexis/nexis-faq-content";
import {
  countUnreadInboxThreads,
  INBOX_REFRESH_EVENT,
  INBOX_THREAD_READ_EVENT,
} from "@/lib/nexis/inbox-read-state";

type InboxUnreadThread = {
  leadId: string;
  messageId: string;
  emailUnread: boolean;
};

function useInboxUnreadCount(): number {
  const readKeys = useInboxReadKeys();
  const [threads, setThreads] = useState<InboxUnreadThread[]>([]);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/nexis/inbox-unread", { credentials: "include" });
      if (!res.ok) {
        setThreads([]);
        return;
      }
      const json = (await res.json()) as { threads?: InboxUnreadThread[] };
      setThreads(json.threads ?? []);
    } catch {
      setThreads([]);
    }
  }, []);

  useEffect(() => {
    void loadThreads();
    const refresh = () => void loadThreads();
    window.addEventListener(INBOX_REFRESH_EVENT, refresh);
    window.addEventListener(INBOX_THREAD_READ_EVENT, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(INBOX_REFRESH_EVENT, refresh);
      window.removeEventListener(INBOX_THREAD_READ_EVENT, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [loadThreads]);

  return countUnreadInboxThreads(threads, readKeys);
}

export function NexisTopbarIconGroup() {
  const faqPanelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [faqOpen, setFaqOpen] = useState(false);
  const unreadCount = useInboxUnreadCount();

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setFaqOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const bellLabel =
    unreadCount > 0
      ? `${unreadCount} new email${unreadCount === 1 ? "" : "s"}`
      : "No new emails";

  return (
    <div className="topbar-icon-group nexis-topbar-icons" ref={rootRef}>
      <Link className="icon-btn" href="/contacts" aria-label="Leads and contacts" title="Leads (Contacts)">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 3h4l2 6-3 2a12 12 0 006 6l2-3 6 2v4a2 2 0 01-2 2C9 20 4 15 4 8a2 2 0 012-2z" />
        </svg>
      </Link>

      <div className="nexis-topbar-faq">
        <button
          type="button"
          className="icon-btn"
          aria-label="FAQ and help"
          aria-expanded={faqOpen}
          aria-controls={faqPanelId}
          title="FAQ"
          onClick={() => setFaqOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9 9a3 3 0 116 0c0 2-3 2-3 4M12 17h.01" />
          </svg>
        </button>

        {faqOpen ? (
          <div id={faqPanelId} className="nexis-topbar-faq__panel card" role="dialog" aria-label="Nexis FAQ">
            <h2 className="nexis-topbar-faq__title">FAQ</h2>
            <NexisFaqContent />
          </div>
        ) : null}
      </div>

      <Link className="icon-btn" href="/settings" aria-label="Settings" title="Settings">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </Link>

      <Link
        href="/inbox"
        className={`icon-btn nexis-topbar-bell${unreadCount > 0 ? " nexis-topbar-bell--active" : ""}`}
        aria-label={bellLabel}
        title={bellLabel}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 8a6 6 0 1112 0c0 4 2 4 2 6H4c0-2 2-2 2-6z" />
          <path d="M10 18a2 2 0 004 0" />
        </svg>
        {unreadCount > 0 ? (
          <span className="nexis-topbar-bell__count" aria-hidden>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </Link>
    </div>
  );
}
