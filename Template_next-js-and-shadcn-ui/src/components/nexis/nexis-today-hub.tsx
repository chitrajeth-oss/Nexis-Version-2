import Link from "next/link";

import { NexisInboxCardsClient } from "@/components/nexis/nexis-inbox-cards-client";
import type { InboxChannelFilter } from "@/components/nexis/nexis-inbox-cards";
import { NexisInboxReminders } from "@/components/nexis/nexis-inbox-reminders";
import { NexisInboxNewMessagesKpi } from "@/components/nexis/nexis-inbox-unread-ui";
import { NexisLeadsEmptyState } from "@/components/nexis/nexis-leads-empty-state";
import type { Lead } from "@/data/leads";
import { demoSmsInboxThreads } from "@/lib/nexis/channel-demo-messages";
import {
  countActiveConversations,
  countEmailThreads,
  countFollowUpsDue,
  countSmsThreads,
} from "@/lib/nexis/dashboard-kpi";
import { filterInboxThreadsByChannel, type InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";
import { nexisOwnerWelcomeName } from "@/lib/nexis/nexis-owner-profile";

export type NexisTodayHubProps = {
  leads: Lead[];
  inboxThreads: InboxThreadRow[];
  ownerDisplayName?: string | null;
  emptyMessage?: string | null;
  loadError?: string | null;
  channel?: InboxChannelFilter;
};

function inboxChannelHref(channel: InboxChannelFilter) {
  return channel === "all" ? "/inbox" : `/inbox?channel=${channel}`;
}

export function NexisTodayHub({
  leads,
  inboxThreads,
  ownerDisplayName = null,
  emptyMessage,
  loadError,
  channel = "all",
}: NexisTodayHubProps) {
  const demoSmsThreads = demoSmsInboxThreads(leads);
  const allInboxThreads = [...inboxThreads, ...demoSmsThreads].sort(
    (a, b) => b.occurredAt.getTime() - a.occurredAt.getTime(),
  );

  const activeConversations = countActiveConversations(inboxThreads, leads);
  const followUpsDue = countFollowUpsDue(inboxThreads, leads);
  const emailThreadCount = countEmailThreads(inboxThreads);
  const smsThreadCount = countSmsThreads(demoSmsThreads);

  const threadRows = filterInboxThreadsByChannel(allInboxThreads, channel);
  const showContent = allInboxThreads.length > 0 || leads.length > 0;

  const channelTab = (ch: InboxChannelFilter, label: string) => (
    <Link
      key={ch}
      href={inboxChannelHref(ch)}
      className={`nexis-filter-link${channel === ch ? " active" : ""}`}
    >
      {label}
    </Link>
  );

  const welcomeName = nexisOwnerWelcomeName(ownerDisplayName);

  return (
    <div className="nexis-inbox-page">
      <div className="nexis-today-hero">
        <h1 className="nexis-today-hero-title">Welcome back, {welcomeName}.</h1>
        <p className="title-line nexis-today-hub-hero-sub" style={{ marginBottom: 0 }}>
          Here&apos;s a quick view of your leads, conversations, and follow-ups.
        </p>
      </div>

      {emptyMessage ? <NexisLeadsEmptyState message={emptyMessage} /> : null}

      {!emptyMessage && !showContent && loadError ? (
        <NexisLeadsEmptyState message={`Could not load leads: ${loadError}`} />
      ) : null}

      {showContent ? (
        <div className="nexis-inbox-page__body">
          <div className="nexis-kpi-row nexis-hub-kpi-row nexis-hub-kpi-row--3">
            <NexisInboxNewMessagesKpi
              inboxThreads={allInboxThreads}
              leads={leads}
              emailThreadCount={emailThreadCount}
              smsThreadCount={smsThreadCount}
            />

            <div className="nexis-kpi-card nexis-hub-stat-card">
              <div className="nexis-hub-stat-title">Active Conversations</div>
              <div className="nexis-hub-stat-sub muted">Ongoing lead discussions</div>
              <div className="nexis-hub-stat-value">{activeConversations}</div>
              <div className="nexis-hub-stat-footer">
                <span className="muted nexis-hub-stat-footnote">Leads with email threads</span>
              </div>
            </div>

            <Link href="/follow-up" className="nexis-kpi-card nexis-hub-stat-card nexis-hub-stat-card--link">
              <div className="nexis-hub-stat-title">Follow-ups Due</div>
              <div className="nexis-hub-stat-sub muted">Emails awaiting your reply</div>
              <div className="nexis-hub-stat-value">{followUpsDue}</div>
              <div className="nexis-hub-stat-footer">
                <span className="muted nexis-hub-stat-footnote">Emails awaiting your reply</span>
              </div>
            </Link>
          </div>

          <div className="nexis-today-hub-split nexis-today-hub-split--inbox">
            <div className="profile-stack nexis-hub-panel nexis-hub-panel--inbox">
              <div className="nexis-hub-panel-head nexis-hub-panel-head--channels">
                <div className="nexis-filter-row nexis-inbox-channel-row">
                  {channelTab("all", "All channels")}
                  {channelTab("email", "Email")}
                  {channelTab("text", "SMS")}
                </div>
              </div>
              <div className="nexis-hub-panel-body nexis-hub-panel-body--inbox">
                <NexisInboxCardsClient
                  threads={threadRows}
                  leads={leads}
                  channel={channel}
                  inboxChip="all"
                  embedded
                />
              </div>
            </div>

            <NexisInboxReminders leads={leads} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
