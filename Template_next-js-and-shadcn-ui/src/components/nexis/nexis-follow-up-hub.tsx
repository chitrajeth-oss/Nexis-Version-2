import Link from "next/link";

import { NexisInboxCardsClient } from "@/components/nexis/nexis-inbox-cards-client";
import { NexisLeadsEmptyState } from "@/components/nexis/nexis-leads-empty-state";
import type { Lead } from "@/data/leads";
import type { InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

export type NexisFollowUpHubProps = {
  leads: Lead[];
  threads: InboxThreadRow[];
  emptyMessage?: string | null;
  loadError?: string | null;
};

export function NexisFollowUpHub({ leads, threads, emptyMessage, loadError }: NexisFollowUpHubProps) {
  const followUpCount = threads.length;
  const showContent = threads.length > 0 || leads.length > 0;

  return (
    <div className="nexis-inbox-page nexis-follow-up-page">
      <div className="nexis-today-hero nexis-follow-up-page__hero">
        <h1 className="nexis-today-hero-title">Follow-ups</h1>
        <div className="nexis-follow-up-page__hero-bar">
          <p className="title-line nexis-today-hub-hero-sub nexis-follow-up-page__hero-sub">
            {followUpCount > 0
              ? `${followUpCount} email${followUpCount === 1 ? "" : "s"} waiting for your response.`
              : "No emails need a follow-up right now."}
          </p>
          <Link href="/inbox" className="nexis-follow-up-page__back">
            Back to Inbox
          </Link>
        </div>
      </div>

      <div className="nexis-follow-up-page__content">
        {emptyMessage ? <NexisLeadsEmptyState message={emptyMessage} /> : null}

        {!emptyMessage && !showContent && loadError ? (
          <NexisLeadsEmptyState message={`Could not load leads: ${loadError}`} />
        ) : null}

        {showContent && !emptyMessage ? (
          <div className="nexis-inbox-page__body">
            <div className="profile-stack nexis-hub-panel nexis-hub-panel--inbox nexis-follow-up-page__panel">
              <div className="nexis-hub-panel-head">
                <div className="nexis-hub-panel-title">Emails to respond</div>
                <p className="nexis-hub-panel-sub muted">
                  One row per lead whose latest email is still waiting for your reply.
                </p>
              </div>
              <div className="nexis-hub-panel-body nexis-hub-panel-body--inbox">
                {threads.length > 0 ? (
                  <NexisInboxCardsClient threads={threads} channel="all" inboxChip="followup" embedded />
                ) : (
                  <p className="muted nexis-inbox-thread-empty">No follow-up emails right now — you&apos;re caught up.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
